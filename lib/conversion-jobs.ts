import { mkdirSync, rmSync, existsSync } from "fs";
import { join } from "path";
import { prisma } from "./prisma";

export const OUTPUT_JOBS_DIR =
  process.env.OUTPUT_JOBS_DIR ?? "/var/www/chat-web/output-jobs";

export const JOB_TTL_MS = 30 * 60 * 1000;            // 30 min after done
export const JOB_TTL_PROCESSING_MS = 60 * 60 * 1000; // 60 min max while processing
export const MAX_ACTIVE_JOBS = 3;

export interface OutputFile {
  name: string;
  mime: string;
  label: string;
  key: string;  // used in download ?key= param
}

export function jobOutputDir(jobId: string): string {
  return join(OUTPUT_JOBS_DIR, jobId);
}

export function ensureJobDir(jobId: string): string {
  const dir = jobOutputDir(jobId);
  mkdirSync(dir, { recursive: true });
  return dir;
}

export async function createConversionJob(params: {
  id: string;
  userId?: string;
  guestSessionId?: string;
  type: string;
  originalName: string;
  outputDir: string;
}) {
  const expiresAt = new Date(Date.now() + JOB_TTL_PROCESSING_MS);
  return prisma.conversionJob.create({
    data: {
      id: params.id,
      userId: params.userId ?? null,
      guestSessionId: params.guestSessionId ?? null,
      type: params.type,
      originalName: params.originalName,
      outputDir: params.outputDir,
      expiresAt,
    },
  });
}

export async function completeConversionJob(jobId: string, files: OutputFile[]) {
  const expiresAt = new Date(Date.now() + JOB_TTL_MS);
  return prisma.conversionJob.update({
    where: { id: jobId },
    data: {
      status: "done",
      outputFiles: JSON.stringify(files),
      expiresAt,
    },
  });
}

export async function failConversionJob(jobId: string, error: string) {
  const expiresAt = new Date(Date.now() + JOB_TTL_MS);
  return prisma.conversionJob.update({
    where: { id: jobId },
    data: { status: "error", error, expiresAt },
  });
}

export async function getConversionJob(
  jobId: string,
  opts?: { userId?: string; guestSessionId?: string }
) {
  const job = await prisma.conversionJob.findUnique({ where: { id: jobId } });
  if (!job) return null;

  // Ownership check — only enforce for authenticated users
  if (opts?.userId && job.userId && job.userId !== opts.userId) return null;

  // Check expiry
  if (job.expiresAt < new Date()) {
    // Clean up async
    deleteJobFiles(jobId, job.outputDir);
    return null;
  }

  return {
    ...job,
    outputFiles: JSON.parse(job.outputFiles || "[]") as OutputFile[],
    expiresIn: Math.max(0, Math.floor((job.expiresAt.getTime() - Date.now()) / 1000)),
  };
}

export async function countActiveJobs(userId?: string, guestSessionId?: string): Promise<number> {
  if (!userId && !guestSessionId) return 0;
  return prisma.conversionJob.count({
    where: {
      status: "processing",
      expiresAt: { gt: new Date() },
      ...(userId ? { userId } : { guestSessionId }),
    },
  });
}

export async function listUserJobs(userId: string, limit = 10) {
  const jobs = await prisma.conversionJob.findMany({
    where: {
      userId,
      expiresAt: { gt: new Date() },
      status: { in: ["done", "processing"] },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return jobs.map((j) => ({
    ...j,
    outputFiles: JSON.parse(j.outputFiles || "[]") as OutputFile[],
    expiresIn: Math.max(0, Math.floor((j.expiresAt.getTime() - Date.now()) / 1000)),
  }));
}

export function deleteJobFiles(jobId: string, outputDir?: string) {
  const dir = outputDir ?? jobOutputDir(jobId);
  try {
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  } catch {}
  // Best-effort DB delete
  prisma.conversionJob
    .delete({ where: { id: jobId } })
    .catch(() => {});
}

export async function cleanupExpiredDbJobs() {
  const expired = await prisma.conversionJob.findMany({
    where: { expiresAt: { lt: new Date() } },
    select: { id: true, outputDir: true },
  });
  for (const job of expired) {
    deleteJobFiles(job.id, job.outputDir);
  }
}
