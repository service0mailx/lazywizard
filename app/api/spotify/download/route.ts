import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { mkdtempSync, createReadStream, rmSync, readdirSync, statSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";
import { getYtdlpAuthArgs, getYtdlpRateLimitArgs } from "@/lib/ytdlp-auth";

interface Track {
  name: string;
  artists: { name: string }[];
}

function safeFilename(name: string): string {
  return name.replace(/[\\\\/:*?"\u003c\u003e|]/g, "_").trim();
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

    const body = await request.json();
    const { tracks, convertToMp3, audioQuality } = body as {
      tracks: Track[];
      convertToMp3?: boolean;
      audioQuality?: "128K" | "192K" | "256K" | "320K";
    };
    const quality = audioQuality || "192K";

    if (!Array.isArray(tracks) || tracks.length === 0) {
      return NextResponse.json({ error: "No tracks provided" }, { status: 400 });
    }

    // Single track -> stream directly
    if (tracks.length === 1) {
      const track = tracks[0];
      const query = `${track.name} ${track.artists.map((a) => a.name).join(" ")}`;

      const [authArgs, rateLimitArgs] = await Promise.all([
        getYtdlpAuthArgs("youtube"),
        getYtdlpRateLimitArgs(),
      ]);

      const args: string[] = [
        ...authArgs,
        "ytsearch1:" + query,
        "-o", "-",
        "--no-playlist",
        "--quiet",
        "--no-warnings",
        "--no-progress",
        "--extractor-args", "youtube:player-js=node",
        ...rateLimitArgs,
      ];
      if (convertToMp3) {
        args.push("-x", "--audio-format", "mp3", "--audio-quality", quality);
      } else {
        args.push("-f", "ba");
      }

      trackUsage({ userId, guestSessionId, guestIp, tool: "spotify", isAdmin }).catch(() => {});

      const proc = spawn("yt-dlp", args, {
        stdio: ["ignore", "pipe", "pipe"],
        detached: false,
      });

      const ext = convertToMp3 ? "mp3" : "m4a";
      const ct = convertToMp3 ? "audio/mpeg" : "audio/mp4";
      const filename = safeFilename(track.name) + "." + ext;

      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          proc.stdout.on("data", (chunk: Buffer) => {
            controller.enqueue(new Uint8Array(chunk));
          });
          proc.stdout.on("end", () => {
            controller.close();
          });
          proc.stdout.on("error", (err) => {
            controller.error(err);
          });
        },
        cancel() {
          proc.stdout.destroy();
          proc.stderr.destroy();
          proc.kill("SIGKILL");
        },
      });

      proc.stderr.on("data", (chunk: Buffer) => {
        console.error("yt-dlp stderr:", chunk.toString());
      });

      proc.on("error", (err) => {
        console.error("yt-dlp spawn error:", err);
      });

      return new NextResponse(stream, {
        headers: {
          "Content-Type": ct,
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Transfer-Encoding": "chunked",
        },
      });
    }

    // Multiple tracks -> download each, tar.gz them
    const outDir = mkdtempSync(join(tmpdir(), "lazywizard-spotify-"));
    const results: { name: string; status: "done" | "failed"; error?: string }[] = [];

    const [batchAuthArgs, batchRateLimitArgs] = await Promise.all([
      getYtdlpAuthArgs("youtube"),
      getYtdlpRateLimitArgs(),
    ]);

    const concurrency = 2;
    for (let i = 0; i < tracks.length; i += concurrency) {
      const batch = tracks.slice(i, i + concurrency);
      await Promise.all(
        batch.map(async (track) => {
          const query = `${track.name} ${track.artists.map((a) => a.name).join(" ")}`;
          const outTemplate = join(outDir, safeFilename(track.name) + ".%(ext)s");
          const args: string[] = [
            ...batchAuthArgs,
            "ytsearch1:" + query,
            "-o", outTemplate,
            "--no-playlist",
            "--quiet",
            "--no-warnings",
            "--extractor-args", "youtube:player-js=node",
            ...batchRateLimitArgs,
          ];
          if (convertToMp3) {
            args.push("-x", "--audio-format", "mp3", "--audio-quality", quality);
          } else {
            args.push("-f", "ba");
          }

          const code = await new Promise<number>((resolve) => {
            const proc = spawn("yt-dlp", args, { stdio: "ignore" });
            proc.on("close", (c) => resolve(c ?? 1));
            proc.on("error", () => resolve(1));
          });

          results.push({
            name: track.name,
            status: code === 0 ? "done" : "failed",
            error: code !== 0 ? "yt-dlp failed" : undefined,
          });
        })
      );
    }

    const doneCount = results.filter((r) => r.status === "done").length;
    if (doneCount === 0) {
      rmSync(outDir, { recursive: true, force: true });
      return NextResponse.json({ error: "All downloads failed", results }, { status: 500 });
    }

    const archivePath = join(tmpdir(), `lazywizard-spotify-${Date.now()}.tar.gz`);
    await new Promise<void>((resolve, reject) => {
      const proc = spawn("tar", ["-czf", archivePath, "-C", outDir, "."], { stdio: "ignore" });
      proc.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`tar exited ${code}`));
      });
      proc.on("error", reject);
    });
    rmSync(outDir, { recursive: true, force: true });

    const stats = {
      total: tracks.length,
      done: doneCount,
      failed: results.filter((r) => r.status === "failed").length,
      results,
    };

    trackUsage({ userId, guestSessionId, guestIp, tool: "spotify" }).catch(() => {});

    const archiveSize = statSync(archivePath).size;
    const fileStream = createReadStream(archivePath);
    const stream = new ReadableStream({
      start(controller) {
        fileStream.on("data", (chunk) => controller.enqueue(chunk));
        fileStream.on("end", () => {
          controller.close();
          rmSync(archivePath, { force: true });
        });
        fileStream.on("error", (err) => {
          controller.error(err);
          rmSync(archivePath, { force: true });
        });
      },
      cancel() {
        fileStream.destroy();
        rmSync(archivePath, { force: true });
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "application/gzip",
        "Content-Length": String(archiveSize),
        "Content-Disposition": `attachment; filename="playlist-${Date.now()}.tar.gz"`,
        "X-Download-Stats": JSON.stringify(stats),
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Download failed" }, { status: 500 });
  }
}
