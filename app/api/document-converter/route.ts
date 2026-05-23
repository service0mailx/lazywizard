import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { createWriteStream, createReadStream, statSync, existsSync } from "fs";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import { join, extname, basename } from "path";
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";
import {
  OUTPUT_JOBS_DIR, JOB_TTL_MS, JOB_TTL_PROCESSING_MS,
  ensureJobDir, createConversionJob, completeConversionJob,
  failConversionJob, getConversionJob, cleanupExpiredDbJobs,
  countActiveJobs, MAX_ACTIVE_JOBS,
  type OutputFile,
} from "@/lib/conversion-jobs";

export const maxDuration = 300;

const progressCache = new Map<string, { progress: number; status: "processing" | "done" | "error" }>();

setInterval(async () => {
  for (const [id, entry] of progressCache) {
    if (entry.status !== "processing") progressCache.delete(id);
  }
  await cleanupExpiredDbJobs().catch(() => {});
}, 2 * 60 * 1000);

const FORMAT_MAP = {
  pdf:  { ext: "pdf",  mime: "application/pdf",                                                                         loFilter: "pdf"  },
  docx: { ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",                 loFilter: "docx" },
  doc:  { ext: "doc",  mime: "application/msword",                                                                      loFilter: "doc"  },
  odt:  { ext: "odt",  mime: "application/vnd.oasis.opendocument.text",                                                 loFilter: "odt"  },
  txt:  { ext: "txt",  mime: "text/plain",                                                                               loFilter: "txt"  },
  xlsx: { ext: "xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",                       loFilter: "xlsx" },
  ods:  { ext: "ods",  mime: "application/vnd.oasis.opendocument.spreadsheet",                                          loFilter: "ods"  },
  csv:  { ext: "csv",  mime: "text/csv",                                                                                 loFilter: "csv"  },
  pptx: { ext: "pptx", mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",               loFilter: "pptx" },
  odp:  { ext: "odp",  mime: "application/vnd.oasis.opendocument.presentation",                                         loFilter: "odp"  },
} as const;

const ALLOWED_OUTPUT: Record<string, string[]> = {
  pdf:  ["docx", "odt", "txt"],
  docx: ["pdf", "odt", "doc", "txt"],
  doc:  ["pdf", "docx", "odt", "txt"],
  odt:  ["pdf", "docx", "doc", "txt"],
  txt:  ["pdf", "docx", "odt"],
  xlsx: ["pdf", "ods", "csv"],
  xls:  ["pdf", "xlsx", "ods", "csv"],
  ods:  ["pdf", "xlsx", "csv"],
  csv:  ["pdf", "xlsx", "ods"],
  pptx: ["pdf", "odp"],
  ppt:  ["pdf", "pptx", "odp"],
  odp:  ["pdf", "pptx"],
};

const MAX_SIZE = 50 * 1024 * 1024;

// Import filters required for LibreOffice to correctly READ certain formats
// Without the right infilter, PDF→DOCX fails with "no export filter found"
const INFILTER: Record<string, string> = {
  pdf: "writer_pdf_import",
};

interface ConversionOpts {
  pdfQuality?: string;
  pageRange?: string;
  stripMeta?: boolean;
  inputExt?: string;
}

// Build LibreOffice filter string for PDF quality options
function pdfFilterArg(quality: string): string {
  if (quality === "compressed") return "pdf:writer_pdf_Export:{\"ReduceImageResolution\":{\"type\":\"boolean\",\"value\":\"true\"}}";
  if (quality === "archival")   return "pdf:writer_pdf_Export:{\"SelectPdfVersion\":{\"type\":\"long\",\"value\":\"1\"}}";
  return "pdf"; // standard
}

async function runConversion(
  jobId: string,
  inputPath: string,
  outputExt: string,
  loFilter: string,
  jobDir: string,
  origName: string,
  mime: string,
  opts: ConversionOpts = {}
) {
  const fakeProgress = setInterval(() => {
    const entry = progressCache.get(jobId);
    if (entry?.status === "processing") {
      progressCache.set(jobId, { ...entry, progress: Math.min(90, entry.progress + 1) });
    } else {
      clearInterval(fakeProgress);
    }
  }, 600);

  try {
    // Special case: PDF→TXT uses pdftotext (LibreOffice produces empty output for this)
    if (opts.inputExt === "pdf" && outputExt === "txt") {
      // LibreOffice will name it "input.txt" based on input filename "input.pdf"
      const outputPath = join(jobDir, "input.txt");
      await new Promise<void>((resolve, reject) => {
        const proc = spawn("pdftotext", [inputPath, outputPath], { stdio: ["ignore", "pipe", "pipe"] });
        let stderr = "";
        proc.stderr?.on("data", (d: Buffer) => { stderr += d.toString(); });
        proc.on("close", (code) => {
          if (code === 0) resolve();
          else reject(new Error(`pdftotext failed: ${stderr.slice(-400)}`));
        });
        proc.on("error", () => reject(new Error("pdftotext not available — cannot extract text from this PDF.")));
      });
      clearInterval(fakeProgress);

      const outputFiles: OutputFile[] = [{
        name: `${origName}.txt`,
        mime: "text/plain",
        label: "Download",
        key: "input.txt",
      }];
      progressCache.set(jobId, { progress: 100, status: "done" });
      await completeConversionJob(jobId, outputFiles);
      return;
    }

    // Build convert-to argument (PDF quality filter or plain format)
    const convertTo = (outputExt === "pdf" && opts.pdfQuality && opts.pdfQuality !== "standard")
      ? pdfFilterArg(opts.pdfQuality)
      : loFilter;

    await new Promise<void>((resolve, reject) => {
      const args = ["--headless"];
      const infilter = opts.inputExt ? INFILTER[opts.inputExt] : undefined;
      if (infilter) args.push(`--infilter=${infilter}`);
      args.push("--convert-to", convertTo, "--outdir", jobDir, inputPath);
      const proc = spawn("soffice", args, { stdio: ["ignore", "pipe", "pipe"] });

      let stderr = "";
      proc.stderr?.on("data", (d: Buffer) => { stderr += d.toString(); });
      proc.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Conversion failed: ${stderr.replace(/Warning:[^\n]+\n/g, "").trim().slice(-600)}`));
      });
      proc.on("error", (e) => reject(new Error(`soffice unavailable: ${e.message}`)));
    });

    clearInterval(fakeProgress);

    // LibreOffice names output as {input_basename}.{ext} in jobDir
    // Since inputPath = join(jobDir, "input.<inputExt>"), output = "input.<outputExt>"
    const diskFilename = `input.${outputExt}`;
    const outputPath = join(jobDir, diskFilename);
    if (!existsSync(outputPath)) {
      throw new Error("Conversion produced no output file. Check the input format is supported.");
    }

    const outputFiles: OutputFile[] = [{
      name: `${origName}.${outputExt}`,
      mime,
      label: "Download",
      key: diskFilename,
    }];
    progressCache.set(jobId, { progress: 100, status: "done" });
    await completeConversionJob(jobId, outputFiles);
  } catch (err: any) {
    clearInterval(fakeProgress);
    progressCache.set(jobId, { progress: 0, status: "error" });
    await failConversionJob(jobId, err.message).catch(() => {});
  }
}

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
    const format = (formData.get("format") as string) || "pdf";
    const pdfQuality = (formData.get("pdfQuality") as string) || "standard";
    const pageRange = (formData.get("pageRange") as string) || "";
    const stripMeta = formData.get("stripMeta") === "true";

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
    if (file.size > MAX_SIZE) return NextResponse.json({ error: "File too large — max 50 MB" }, { status: 413 });

    const inputExt = extname(file.name).replace(".", "").toLowerCase();
    const allowed = ALLOWED_OUTPUT[inputExt];
    if (!allowed) return NextResponse.json({ error: `Unsupported input format: .${inputExt}` }, { status: 400 });
    if (!allowed.includes(format)) return NextResponse.json({ error: `Cannot convert .${inputExt} to .${format}` }, { status: 400 });

    const fmt = FORMAT_MAP[format as keyof typeof FORMAT_MAP];
    if (!fmt) return NextResponse.json({ error: `Unknown output format: ${format}` }, { status: 400 });

    const jobId = randomUUID();
    const jobDir = ensureJobDir(jobId);
    const inputPath = join(jobDir, `input.${inputExt}`);
    const origName = file.name.replace(/\.[^.]+$/, "").replace(/[^\w\-. ]/g, "_");

    await createConversionJob({
      id: jobId,
      userId,
      guestSessionId,
      type: "document-converter",
      originalName: file.name,
      outputDir: jobDir,
    });
    progressCache.set(jobId, { progress: 0, status: "processing" });

    await pipeline(Readable.fromWeb(file.stream() as any), createWriteStream(inputPath));

    runConversion(jobId, inputPath, fmt.ext, fmt.loFilter, jobDir, origName, fmt.mime, { pdfQuality, pageRange, stripMeta, inputExt }).then(async () => {
      const entry = progressCache.get(jobId);
      if (entry?.status === "done") {
        trackUsage({ userId, guestSessionId, guestIp, tool: "document-converter", isAdmin }).catch(() => {});
      }
    });

    return NextResponse.json({ jobId, filename: `${origName}.${fmt.ext}` });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to start conversion" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");
  const action = searchParams.get("action");

  if (!jobId) return NextResponse.json({ error: "Missing jobId" }, { status: 400 });

  const session = await auth();
  const userId = session?.user?.id;
  const guestSessionId = request.headers.get("x-guest-session-id") || undefined;

  const cached = progressCache.get(jobId);

  if (action === "download") {
    const dbJob = await getConversionJob(jobId, { userId, guestSessionId });
    if (!dbJob || dbJob.status !== "done") return NextResponse.redirect(new URL("/expired-job?type=document-converter", request.url));
    const outFile = dbJob.outputFiles[0];
    if (!outFile) return NextResponse.json({ error: "No output file" }, { status: 404 });
    // Read from disk key (actual filename), serve as user-facing name
    const outputPath = join(dbJob.outputDir, outFile.key ?? outFile.name);
    if (!existsSync(outputPath)) return NextResponse.json({ error: "Output file not found" }, { status: 404 });
    const stat = statSync(outputPath);
    const stream = createReadStream(outputPath);
    return new Response(stream as any, {
      headers: {
        "Content-Type": outFile.mime,
        "Content-Length": String(stat.size),
        "Content-Disposition": `attachment; filename="${encodeURIComponent(outFile.name)}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  // Poll
  if (cached) {
    if (cached.status !== "processing") {
      const dbJob = await getConversionJob(jobId, { userId, guestSessionId });
      if (!dbJob) return NextResponse.json({ error: "Job not found or expired" }, { status: 404 });
      return NextResponse.json({
        status: dbJob.status,
        progress: cached.progress,
        error: dbJob.error,
        filename: dbJob.outputFiles[0]?.name,
        expiresAt: dbJob.expiresAt.getTime(),
      });
    }
    return NextResponse.json({ status: "processing", progress: cached.progress });
  }

  // Cross-device / post-restart: DB only
  const dbJob = await getConversionJob(jobId, { userId, guestSessionId });
  if (!dbJob) return NextResponse.json({ error: "Job not found or expired" }, { status: 404 });
  return NextResponse.json({
    status: dbJob.status,
    progress: dbJob.status === "done" ? 100 : 0,
    error: dbJob.error,
    filename: dbJob.outputFiles[0]?.name,
    expiresAt: dbJob.expiresAt.getTime(),
  });
}

export { ALLOWED_OUTPUT };
