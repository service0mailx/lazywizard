import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { rmSync, statSync, existsSync, createReadStream, writeFileSync } from "fs";
import { join, basename, extname } from "path";
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";
import {
  ensureJobDir, createConversionJob, completeConversionJob,
  failConversionJob, getConversionJob, cleanupExpiredDbJobs,
  countActiveJobs, MAX_ACTIVE_JOBS,
  type OutputFile,
} from "@/lib/conversion-jobs";

export const maxDuration = 300;

const MAX_SIZE = 100 * 1024 * 1024; // 100 MB

const VOCAL_REMOVER_SCRIPT =
  process.env.VOCAL_REMOVER_SCRIPT_PATH ??
  "/var/www/chat-web/scripts/vocal_remover.py";

// In-memory progress cache (percentage only — status comes from DB)
const progressCache = new Map<string, number>();

// Auto-cleanup expired DB jobs every 2 minutes
setInterval(async () => {
  await cleanupExpiredDbJobs().catch(() => {});
}, 2 * 60 * 1000);

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    const tier = (session?.user?.plan as string) || "guest";
    const isAdmin = session?.user?.isAdmin ?? false;
    const guestSessionId = request.headers.get("x-guest-session-id") || undefined;
    const guestIp = request.headers.get("x-forwarded-for") || undefined;

    const usageCheck = await checkUsage({ userId, guestSessionId, guestIp, tier, isAdmin });
    if (!usageCheck.allowed) {
      return NextResponse.json({ error: "Daily usage limit reached", usage: usageCheck }, { status: 429 });
    }

    const activeCount = await countActiveJobs(userId, guestSessionId);
    if (activeCount >= MAX_ACTIVE_JOBS) {
      return NextResponse.json({ error: "You have 3 active jobs in queue. Please wait for one to finish.", code: "MAX_JOBS" }, { status: 429 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    if (file.size > MAX_SIZE) return NextResponse.json({ error: "File too large. Max 100 MB." }, { status: 413 });

    const ext = extname(file.name) || ".mp3";
    const jobId = randomUUID();

    const jobDir = ensureJobDir(jobId);
    const inputPath = join(jobDir, "input" + ext);
    const outDir = join(jobDir, "separated");

    // Save file to disk
    const buffer = Buffer.from(await file.arrayBuffer());
    writeFileSync(inputPath, buffer);

    // Create DB record
    await createConversionJob({
      id: jobId,
      userId,
      guestSessionId,
      type: "vocal-remover",
      originalName: file.name,
      outputDir: jobDir,
    });
    progressCache.set(jobId, 0);

    // Fake progress: increment 1% every 5 seconds up to 90%
    // VPS processes audio at ~2.4x real-time, so a 3-min song takes ~7 min
    const progressInterval = setInterval(() => {
      const current = progressCache.get(jobId);
      if (current !== undefined && current < 90) {
        progressCache.set(jobId, current + 1);
      } else if (current === undefined) {
        clearInterval(progressInterval);
      }
    }, 5000);

    // Run demucs in background
    const proc = spawn("python3", [VOCAL_REMOVER_SCRIPT, inputPath, outDir]);
    let stderr = "";
    proc.stderr?.on("data", (d: Buffer) => { stderr += d.toString(); });
    proc.on("close", async (code) => {
      clearInterval(progressInterval);
      progressCache.delete(jobId);
      if (code === 0) {
        // demucs outputs to: outDir/htdemucs/{input_basename}/vocals.mp3 and no_vocals.mp3
        const baseName = basename(inputPath, extname(inputPath));
        const stemDir = join(outDir, "htdemucs", baseName);
        const vocalsPath = join(stemDir, "vocals.mp3");
        const noVocalsPath = join(stemDir, "no_vocals.mp3");
        const files: OutputFile[] = [];
        if (existsSync(vocalsPath)) files.push({ name: "vocals.mp3", mime: "audio/mpeg", label: "Vocals", key: "vocals" });
        if (existsSync(noVocalsPath)) files.push({ name: "no_vocals.mp3", mime: "audio/mpeg", label: "Instrumental", key: "no_vocals" });
        await completeConversionJob(jobId, files).catch(() => {});
      } else {
        const errMsg = code === 2
          ? "demucs is not installed on the server"
          : `Separation failed: ${stderr.slice(-300)}`;
        await failConversionJob(jobId, errMsg).catch(() => {});
      }
    });
    proc.on("error", async (e) => {
      clearInterval(progressInterval);
      progressCache.delete(jobId);
      await failConversionJob(jobId, `python3 not available: ${e.message}`).catch(() => {});
    });

    // Fire-and-forget usage tracking — only after job completes
    // (tracked synchronously here so guest sessions without polling still count)
    await trackUsage({ userId, guestSessionId, guestIp, tool: "vocal-remover", isAdmin });

    return NextResponse.json({ jobId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to start separation" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");
  const download = searchParams.get("download"); // "vocals" | "no_vocals"

  if (!jobId) return NextResponse.json({ error: "jobId required" }, { status: 400 });

  const session = await auth();
  const userId = session?.user?.id;
  const guestSessionId = request.headers.get("x-guest-session-id") || undefined;

  if (download) {
    // Download — always use DB (cross-device support)
    const dbJob = await getConversionJob(jobId, { userId, guestSessionId });
    if (!dbJob || dbJob.status !== "done") {
      return NextResponse.redirect(new URL("/expired-job?type=vocal-remover", request.url));
    }
    const fileEntry = dbJob.outputFiles.find((f) => f.key === download);
    if (!fileEntry) return NextResponse.json({ error: "Stem not available" }, { status: 404 });

    // Find the actual stem file by scanning the separated dir
    const { readdirSync } = await import("fs");
    let stemDir: string | null = null;
    const htdemucsDir = join(dbJob.outputDir, "separated", "htdemucs");
    if (existsSync(htdemucsDir)) {
      const subdirs = readdirSync(htdemucsDir);
      if (subdirs.length > 0) stemDir = join(htdemucsDir, subdirs[0]);
    }
    if (!stemDir) return NextResponse.json({ error: "Stem directory not found" }, { status: 404 });

    const filePath = join(stemDir, fileEntry.name);
    if (!existsSync(filePath)) return NextResponse.json({ error: "File not found" }, { status: 404 });

    const stat = statSync(filePath);
    const stream = createReadStream(filePath);
    const filename = download === "vocals" ? "vocals.mp3" : "instrumental.mp3";
    return new Response(stream as any, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(stat.size),
        "Cache-Control": "no-store",
      },
    });
  }

  // Poll endpoint
  const liveProgress = progressCache.get(jobId);
  if (liveProgress !== undefined) {
    // Job is actively processing on this server instance
    return NextResponse.json({
      status: "processing",
      progress: liveProgress,
      hasVocals: false,
      hasNoVocals: false,
      expiresIn: null,
    });
  }

  // Not in cache — check DB (cross-device or post-completion)
  const dbJob = await getConversionJob(jobId, { userId, guestSessionId });
  if (!dbJob) return NextResponse.json({ error: "Job not found or expired" }, { status: 404 });

  const hasVocals = dbJob.outputFiles.some((f) => f.key === "vocals");
  const hasNoVocals = dbJob.outputFiles.some((f) => f.key === "no_vocals");

  return NextResponse.json({
    status: dbJob.status,
    progress: dbJob.status === "done" ? 100 : 0,
    error: dbJob.error,
    hasVocals,
    hasNoVocals,
    expiresIn: dbJob.expiresIn,
  });
}
