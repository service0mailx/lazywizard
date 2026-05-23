import { NextRequest, NextResponse } from "next/server";
import { spawn, execSync } from "child_process";
import { createWriteStream, createReadStream, statSync, existsSync } from "fs";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import { join, extname } from "path";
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

// In-memory progress cache — fast polling during active conversions
// Source of truth for status/files is the DB (via lib/conversion-jobs)
const progressCache = new Map<string, { progress: number; status: "processing" | "done" | "error" }>();

// Auto-cleanup: stale in-memory entries + expired DB jobs
setInterval(async () => {
  // Clean up in-memory cache for jobs that are done/expired
  for (const [id, entry] of progressCache) {
    if (entry.status !== "processing") progressCache.delete(id);
  }
  // Clean up expired DB jobs and their files
  await cleanupExpiredDbJobs().catch(() => {});
}, 2 * 60 * 1000);

const FORMAT_MAP = {
  mp4:  { ext: "mp4",  type: "video", vcodec: "libx264",    acodec: "aac",         mime: "video/mp4" },
  mkv:  { ext: "mkv",  type: "video", vcodec: "libx264",    acodec: "aac",         mime: "video/x-matroska" },
  webm: { ext: "webm", type: "video", vcodec: "libvpx-vp9", acodec: "libvorbis",   mime: "video/webm" },
  avi:  { ext: "avi",  type: "video", vcodec: "mpeg4",      acodec: "libmp3lame",  mime: "video/x-msvideo" },
  mov:  { ext: "mov",  type: "video", vcodec: "libx264",    acodec: "aac",         mime: "video/quicktime" },
  gif:  { ext: "gif",  type: "video", vcodec: null,         acodec: null,          mime: "image/gif" },
  mp3:  { ext: "mp3",  type: "audio", vcodec: null, acodec: "libmp3lame", mime: "audio/mpeg" },
  m4a:  { ext: "m4a",  type: "audio", vcodec: null, acodec: "aac",        mime: "audio/mp4" },
  ogg:  { ext: "ogg",  type: "audio", vcodec: null, acodec: "libvorbis",  mime: "audio/ogg" },
  wav:  { ext: "wav",  type: "audio", vcodec: null, acodec: "pcm_s16le",  mime: "audio/wav" },
  flac: { ext: "flac", type: "audio", vcodec: null, acodec: "flac",       mime: "audio/flac" },
} as const;

const QUALITY_MAP = {
  low:      { x264: "32", vp9: "40", mpeg4: "22" },
  medium:   { x264: "23", vp9: "31", mpeg4: "12" },
  high:     { x264: "17", vp9: "24", mpeg4: "4"  },
  lossless: { x264: "0",  vp9: "0",  mpeg4: "1"  },
};

const AUDIO_BITRATE: Record<string, Record<string, string>> = {
  low:      { mp3: "128k", m4a: "128k", ogg: "128k", wav: "", flac: "" },
  medium:   { mp3: "192k", m4a: "192k", ogg: "192k", wav: "", flac: "" },
  high:     { mp3: "320k", m4a: "256k", ogg: "256k", wav: "", flac: "" },
  lossless: { mp3: "320k", m4a: "256k", ogg: "256k", wav: "", flac: "" },
};

const MAX_SIZE = 500 * 1024 * 1024;

function getDuration(inputPath: string): number {
  try {
    const out = execSync(
      `ffprobe -v quiet -show_entries format=duration -of csv=p=0 "${inputPath}"`,
      { timeout: 30000 }
    ).toString().trim();
    const d = parseFloat(out);
    return isNaN(d) ? 0 : d;
  } catch {
    return 0;
  }
}

async function runConversion(
  jobId: string,
  args: string[],
  outputPath: string,
  inputPath: string,
  filename: string,
  mime: string,
) {
  const totalDuration = getDuration(inputPath);

  try {
    // -progress pipe:1 writes out_time_ms=N lines to stdout for real progress
    const fullArgs = ["-progress", "pipe:1", ...args];

    await new Promise<void>((resolve, reject) => {
      const proc = spawn("ffmpeg", fullArgs, { stdio: ["ignore", "pipe", "pipe"] });
      let stderr = "";

      proc.stdout?.on("data", (d: Buffer) => {
        if (totalDuration <= 0) return;
        const match = d.toString().match(/out_time_ms=(\d+)/);
        if (match) {
          const ms = parseInt(match[1]);
          const pct = Math.min(99, Math.round((ms / 1000 / totalDuration) * 100));
          const entry = progressCache.get(jobId);
          if (entry?.status === "processing") progressCache.set(jobId, { ...entry, progress: pct });
        }
      });

      proc.stderr?.on("data", (d: Buffer) => { stderr += d.toString(); });
      proc.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Conversion failed: ${stderr.slice(-600)}`));
      });
      proc.on("error", (e) => reject(new Error(`ffmpeg unavailable: ${e.message}`)));
    });

    const size = statSync(outputPath).size;
    const files: OutputFile[] = [{ name: filename, mime, label: "Download", key: "output" }];
    progressCache.set(jobId, { progress: 100, status: "done" });
    await completeConversionJob(jobId, files);
  } catch (err: any) {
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
    const format = (formData.get("format") as string) || "mp4";
    const quality = (formData.get("quality") as string) || "medium";
    const resolution = (formData.get("resolution") as string) || "original";
    const trimStart = (formData.get("trimStart") as string) || "";
    const trimEnd = (formData.get("trimEnd") as string) || "";
    const stripAudio = formData.get("stripAudio") === "true";

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
    if (file.size > MAX_SIZE) return NextResponse.json({ error: "File too large — max 500 MB" }, { status: 413 });

    const fmt = FORMAT_MAP[format as keyof typeof FORMAT_MAP] ?? FORMAT_MAP.mp4;
    const inputExt = extname(file.name) || ".mp4";
    const jobId = randomUUID();
    const jobDir = ensureJobDir(jobId);
    const inputPath = join(jobDir, `input${inputExt}`);
    const outputPath = join(jobDir, `output.${fmt.ext}`);
    const origName = file.name.replace(/\.[^.]+$/, "").replace(/[^\w\-. ]/g, "_");
    const filename = `${origName}_converted.${fmt.ext}`;

    await createConversionJob({
      id: jobId,
      userId,
      guestSessionId,
      type: "video-converter",
      originalName: file.name,
      outputDir: jobDir,
    });

    progressCache.set(jobId, { progress: 0, status: "processing" });

    // Stream upload to disk — avoids loading entire file into memory as ArrayBuffer
    await pipeline(Readable.fromWeb(file.stream() as any), createWriteStream(inputPath));

    const q = QUALITY_MAP[quality as keyof typeof QUALITY_MAP] ?? QUALITY_MAP.medium;
    const scaleH = resolution !== "original" ? resolution.replace("p", "") : null;
    const args: string[] = ["-y", "-loglevel", "error"];

    if (trimStart) args.push("-ss", trimStart);
    if (trimEnd) args.push("-to", trimEnd);
    args.push("-i", inputPath);

    if (fmt.type === "audio") {
      args.push("-vn", "-c:a", fmt.acodec!);
      const br = AUDIO_BITRATE[quality]?.[format];
      if (br) args.push("-b:a", br);
      if (format === "m4a") args.push("-f", "ipod");
    } else if (format === "gif") {
      const scaleFilter = scaleH ? `scale=-2:${scaleH}:flags=lanczos,` : "";
      args.push(
        "-filter_complex",
        `[0:v]${scaleFilter}split[s0][s1];[s0]palettegen=max_colors=256[p];[s1][p]paletteuse=dither=bayer`,
        "-loop", "0"
      );
    } else {
      if (fmt.vcodec) {
        args.push("-c:v", fmt.vcodec);
        if (fmt.vcodec === "libx264") {
          args.push("-crf", q.x264, "-preset", "fast");
          if (format === "mp4") args.push("-movflags", "+faststart");
        } else if (fmt.vcodec === "libvpx-vp9") {
          args.push("-crf", q.vp9, "-b:v", "0");
        } else if (fmt.vcodec === "mpeg4") {
          args.push("-q:v", q.mpeg4);
        }
        if (scaleH) args.push("-vf", `scale=-2:${scaleH}`);
      }
      if (stripAudio) args.push("-an");
      else if (fmt.acodec) args.push("-c:a", fmt.acodec, "-b:a", "192k");
    }

    args.push(outputPath);

    // Fire-and-forget — client polls for status
    runConversion(jobId, args, outputPath, inputPath, filename, fmt.mime).then(async () => {
      const entry = progressCache.get(jobId);
      if (entry?.status === "done") {
        await trackUsage({ userId, guestSessionId, guestIp, tool: "video-converter", isAdmin }).catch(() => {});
      }
    });

    return NextResponse.json({ jobId, filename });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to start conversion" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");
  const action = searchParams.get("action");

  if (!jobId) return NextResponse.json({ error: "Missing jobId" }, { status: 400 });

  // Get auth for ownership check
  const session = await auth();
  const userId = session?.user?.id;
  const guestSessionId = request.headers.get("x-guest-session-id") || undefined;

  // Check in-memory cache first (has live progress for active jobs)
  const cached = progressCache.get(jobId);

  if (action === "download") {
    // For downloads, always use DB (supports cross-device)
    const job = await getConversionJob(jobId, { userId, guestSessionId });
    if (!job || job.status !== "done") return NextResponse.redirect(new URL("/expired-job?type=video-converter", request.url));

    const outputPath = join(job.outputDir, `output.${job.outputFiles[0]?.name.split(".").pop() ?? "mp4"}`);
    if (!existsSync(outputPath)) return NextResponse.json({ error: "Output file not found" }, { status: 404 });

    const stat = statSync(outputPath);
    const fileStream = createReadStream(outputPath);
    const stream = Readable.toWeb(fileStream) as ReadableStream<Uint8Array>;
    return new NextResponse(stream, {
      headers: {
        "Content-Type": job.outputFiles[0]?.mime ?? "application/octet-stream",
        "Content-Length": String(stat.size),
        "Content-Disposition": `attachment; filename="${encodeURIComponent(job.outputFiles[0]?.name ?? "output")}"`,
        "Cache-Control": "no-store",
        "X-Output-Filename": encodeURIComponent(job.outputFiles[0]?.name ?? "output"),
        "X-Output-Size": String(stat.size),
      },
    });
  }

  // Poll endpoint — use cache if available, fall back to DB
  if (cached) {
    // Get DB for filename/size metadata if done
    if (cached.status === "done" || cached.status === "error") {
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
    // Still processing — return from cache
    return NextResponse.json({
      status: "processing",
      progress: cached.progress,
    });
  }

  // Not in cache — check DB (cross-device or post-restart)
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
