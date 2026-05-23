import { NextRequest, NextResponse } from "next/server";
import { starnestFetch, getStarnestHeaders } from "@/lib/starnest";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";
import { logger } from "@/lib/logger";
import { spawn } from "child_process";
import { existsSync, statSync, createWriteStream, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import { randomUUID } from "crypto";
import { getYtdlpAuthArgs } from "@/lib/ytdlp-auth";
import {
  ensureJobDir, createConversionJob, completeConversionJob,
  failConversionJob, getConversionJob, cleanupExpiredDbJobs,
  countActiveJobs, MAX_ACTIVE_JOBS,
} from "@/lib/conversion-jobs";

export const maxDuration = 300;

const TRANSCRIBE_SCRIPT = process.env.TRANSCRIBE_SCRIPT_PATH ?? "/var/www/chat-web/scripts/transcribe.py";
const WHISPER_MODEL = process.env.WHISPER_MODEL ?? "small";

const progressCache = new Map<string, number>();

setInterval(async () => {
  await cleanupExpiredDbJobs().catch(() => {});
}, 2 * 60 * 1000);

function formatTranscript(raw: any): string {
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw)) {
    return raw.map((item: any) => `[${(item.start ?? 0).toFixed(2)}s] ${item.text ?? ""}`).join("\n");
  }
  return JSON.stringify(raw, null, 2);
}

async function downloadDirect(url: string, destPath: string): Promise<void> {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching media URL`);
  if (!res.body) throw new Error("No response body from media URL");
  const ws = createWriteStream(destPath);
  await pipeline(Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0]), ws);
}

async function ytdlpDownloadAudio(url: string, outPath: string, facebook: boolean): Promise<void> {
  const authArgs = facebook ? await getYtdlpAuthArgs("facebook") : [];
  return new Promise((resolve, reject) => {
    const args = [
      ...authArgs, url,
      "--no-playlist", "--quiet", "--no-warnings",
      "-f", "bestaudio", "-x", "--audio-format", "mp3", "--audio-quality", "128K",
      "-o", outPath,
    ];
    const proc = spawn("yt-dlp", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    proc.stderr?.on("data", (d: Buffer) => { stderr += d.toString(); });
    proc.on("close", (code) => code === 0 ? resolve() : reject(new Error(`yt-dlp failed (exit ${code}): ${stderr.slice(-500)}`)));
    proc.on("error", (e) => reject(new Error(`yt-dlp not available: ${e.message}`)));
  });
}

async function ffmpegToMp3(inputPath: string, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", ["-i", inputPath, "-vn", "-ar", "16000", "-ac", "1", "-b:a", "64k", "-f", "mp3", outputPath, "-y"],
      { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    proc.stderr?.on("data", (d: Buffer) => { stderr += d.toString(); });
    proc.on("close", (code) => code === 0 ? resolve() : reject(new Error(`ffmpeg failed: ${stderr.slice(-500)}`)));
    proc.on("error", (e) => reject(new Error(`ffmpeg not available: ${e.message}`)));
  });
}

function spawnWhisper(audioPath: string): Promise<string> {
  if (statSync(audioPath).size === 0) throw new Error("Audio extraction produced an empty file");
  return new Promise((resolve, reject) => {
    const proc = spawn("python3", [TRANSCRIBE_SCRIPT, audioPath, WHISPER_MODEL], { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    proc.stdout?.on("data", (d: Buffer) => { stdout += d.toString(); });
    proc.stderr?.on("data", (d: Buffer) => { stderr += d.toString(); });
    proc.on("close", (code) => {
      const text = stdout.trim();
      if (code === 0 && text) resolve(text);
      else if (code === 3) reject(new Error("No speech detected in the audio"));
      else if (code === 2) reject(new Error("faster-whisper is not installed on the server"));
      else reject(new Error(`Transcription failed (exit ${code}): ${stderr.slice(-400)}`));
    });
    proc.on("error", (e) => reject(new Error(`python3 not available: ${e.message}`)));
  });
}

async function runJob(jobId: string, jobDir: string, opts: {
  url: string; source: string;
  userId?: string; guestSessionId?: string; guestIp?: string; isAdmin: boolean;
}) {
  // YouTube is fast (~2-5s), others need yt-dlp + whisper (~2-10 min)
  const tickMs = opts.source === "youtube" ? 300 : 5000;
  const progressInterval = setInterval(() => {
    const cur = progressCache.get(jobId);
    if (cur !== undefined && cur < 90) progressCache.set(jobId, cur + 1);
    else if (cur === undefined) clearInterval(progressInterval);
  }, tickMs);

  try {
    let content = "";

    if (opts.source === "youtube") {
      const headers = getStarnestHeaders({ "Content-Type": "application/json" });
      const res = await starnestFetch("/api/youtube/transcript", {
        method: "POST", headers, body: JSON.stringify({ url: opts.url }), fallback: true,
      });
      const text = await res.text();
      let data: any = {};
      try { data = JSON.parse(text); } catch { throw new Error(`Invalid backend response: ${text.slice(0, 200)}`); }
      if (!res.ok) throw new Error(data.message || data.error || `Backend error: ${res.status}`);
      if (typeof data === "string") content = data;
      else if (data.transcript) content = formatTranscript(data.transcript);
      else if (data.data?.transcript) content = formatTranscript(data.data.transcript);
      else if (data.output) content = formatTranscript(data.output);
      else content = JSON.stringify(data, null, 2);
    } else {
      const audioPath = join(jobDir, "audio.mp3");
      if (opts.source === "facebook") {
        await ytdlpDownloadAudio(opts.url, audioPath, true);
      } else {
        const rawPath = join(jobDir, "raw_media");
        await downloadDirect(opts.url, rawPath);
        await ffmpegToMp3(rawPath, audioPath);
      }
      if (!existsSync(audioPath) || statSync(audioPath).size === 0)
        throw new Error("Audio extraction produced no output. Check the URL is a valid media file.");
      content = await spawnWhisper(audioPath);
    }

    writeFileSync(join(jobDir, "result.txt"), content, "utf-8");
    await completeConversionJob(jobId, [{ name: "result.txt", mime: "text/plain", label: "Transcript", key: "result" }]);
    await trackUsage({ userId: opts.userId, guestSessionId: opts.guestSessionId, guestIp: opts.guestIp, tool: "transcript", isAdmin: opts.isAdmin });
  } catch (e: any) {
    logger.error("Transcript job error", { jobId, error: e });
    await failConversionJob(jobId, e.message || "Transcription failed").catch(() => {});
  } finally {
    clearInterval(progressInterval);
    progressCache.delete(jobId);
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

    const body = await request.json();
    const { url, source = "youtube" } = body;
    if (!url) return NextResponse.json({ error: "URL is required" }, { status: 400 });

    const jobId = randomUUID();
    const jobDir = ensureJobDir(jobId);

    await createConversionJob({
      id: jobId, userId, guestSessionId,
      type: "transcript", originalName: url.slice(0, 200), outputDir: jobDir,
    });
    progressCache.set(jobId, 0);

    runJob(jobId, jobDir, { url, source, userId, guestSessionId, guestIp, isAdmin });

    return NextResponse.json({ jobId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to start transcription" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");
  if (!jobId) return NextResponse.json({ error: "jobId required" }, { status: 400 });

  const session = await auth();
  const userId = session?.user?.id;
  const guestSessionId = request.headers.get("x-guest-session-id") || undefined;

  // Direct file download
  if (searchParams.get("download") === "1") {
    const dbJob = await getConversionJob(jobId, { userId, guestSessionId });
    if (!dbJob || dbJob.status !== "done") {
      return NextResponse.redirect(new URL("/expired-job?type=transcript", request.url));
    }
    const resultPath = join(dbJob.outputDir, "result.txt");
    if (!existsSync(resultPath)) return NextResponse.redirect(new URL("/expired-job?type=transcript", request.url));
    const content = readFileSync(resultPath, "utf-8");
    return new Response(content, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="transcript.txt"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const liveProgress = progressCache.get(jobId);
  if (liveProgress !== undefined) {
    return NextResponse.json({ status: "processing", progress: liveProgress });
  }

  const dbJob = await getConversionJob(jobId, { userId, guestSessionId });
  if (!dbJob) return NextResponse.json({ error: "Job not found or expired" }, { status: 404 });

  let content: string | undefined;
  if (dbJob.status === "done") {
    const resultPath = join(dbJob.outputDir, "result.txt");
    if (existsSync(resultPath)) content = readFileSync(resultPath, "utf-8");
  }

  return NextResponse.json({
    status: dbJob.status,
    progress: dbJob.status === "done" ? 100 : 0,
    error: dbJob.error,
    content,
    expiresIn: dbJob.expiresIn,
  });
}
