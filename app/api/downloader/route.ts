import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { createReadStream, mkdtempSync, rmSync, readdirSync, statSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";
import { detectPlatform, getYtdlpAuthArgs, getYtdlpRateLimitArgs } from "@/lib/ytdlp-auth";

interface DownloadBody {
  url: string;
  format?: "mp4" | "mp3" | "best";
  quality?: "best" | "1080" | "720" | "480";
  noWatermark?: boolean;
  subtitles?: boolean;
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
      return NextResponse.json(
        { error: "Daily usage limit reached", usage: usageCheck },
        { status: 429 }
      );
    }

    const body = (await request.json()) as DownloadBody;
    const { url, format = "best", quality = "best", noWatermark = false, subtitles = false } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const outDir = mkdtempSync(join(tmpdir(), "lazywizard-dl-"));
    const outTemplate = join(outDir, "download.%(ext)s");

    const platform = detectPlatform(url);
    const [authArgs, rateLimitArgs] = await Promise.all([
      getYtdlpAuthArgs(platform),
      getYtdlpRateLimitArgs(),
    ]);

    const args: string[] = [
      ...authArgs,
      url,
      "--no-playlist",
      "--quiet",
      "--no-warnings",
      "--no-progress",
      "-o", outTemplate,
      "--extractor-args", "youtube:player-js=node",
      ...rateLimitArgs,
    ];

    if (noWatermark) {
      args.push("--extractor-args", "tiktok:no_watermark=1");
    }

    if (format === "mp3") {
      args.push("-f", "bestaudio", "-x", "--audio-format", "mp3", "--audio-quality", "192K");
    } else {
      const heightFilter = quality !== "best" ? `[height<=${quality}]` : "";
      args.push("-f", `bestvideo${heightFilter}+bestaudio/best`, "--merge-output-format", "mp4");
      if (subtitles) {
        args.push("--write-auto-sub", "--embed-subs", "--sub-lang", "en");
      }
    }

    trackUsage({ userId, guestSessionId, guestIp, tool: "download", isAdmin }).catch(() => {});

    await new Promise<void>((resolve, reject) => {
      const proc = spawn("yt-dlp", args, { stdio: "ignore" });
      proc.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`yt-dlp exited with code ${code}`));
      });
      proc.on("error", (err) => reject(err));
    });

    const files = readdirSync(outDir);
    if (files.length === 0) {
      rmSync(outDir, { recursive: true, force: true });
      return NextResponse.json({ error: "Downloaded file is empty" }, { status: 500 });
    }

    const downloadedFile = join(outDir, files[0]);
    const ct = format === "mp3" ? "audio/mpeg" : "video/mp4";
    const ext = format === "mp3" ? "mp3" : "mp4";
    const fileSize = statSync(downloadedFile).size;

    const fileStream = createReadStream(downloadedFile);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        fileStream.on("data", (chunk) => {
          controller.enqueue(new Uint8Array(chunk as Buffer));
        });
        fileStream.on("end", () => {
          controller.close();
          rmSync(outDir, { recursive: true, force: true });
        });
        fileStream.on("error", (err) => {
          controller.error(err);
          rmSync(outDir, { recursive: true, force: true });
        });
      },
      cancel() {
        fileStream.destroy();
        rmSync(outDir, { recursive: true, force: true });
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": ct,
        "Content-Length": String(fileSize),
        "Content-Disposition": `attachment; filename="download.${ext}"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Download failed" },
      { status: 500 }
    );
  }
}
