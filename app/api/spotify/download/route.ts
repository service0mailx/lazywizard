import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { mkdtempSync, createReadStream, rmSync, readdirSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";

interface Track {
  name: string;
  artists: { name: string }[];
}

function safeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "_").trim();
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    const tier = (session?.user?.plan as string) || "guest";
    const guestSessionId = request.headers.get("x-guest-session-id") || undefined;
    const guestIp = request.headers.get("x-forwarded-for") || undefined;

    const usageCheck = await checkUsage({ userId, guestSessionId, guestIp, tier });
    if (!usageCheck.allowed) {
      return NextResponse.json(
        { error: "Daily usage limit reached", usage: usageCheck },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { tracks, convertToMp3 } = body as { tracks: Track[]; convertToMp3?: boolean };

    if (!Array.isArray(tracks) || tracks.length === 0) {
      return NextResponse.json({ error: "No tracks provided" }, { status: 400 });
    }

    // Single track -> return file directly
    if (tracks.length === 1) {
      const track = tracks[0];
      const outDir = mkdtempSync(join(tmpdir(), "aivault-spotify-"));
      const outTemplate = join(outDir, "%(title)s.%(ext)s");
      const query = `${track.name} ${track.artists.map((a) => a.name).join(" ")}`;

      const args: string[] = [
        "ytsearch1:" + query,
        "-o", outTemplate,
        "--no-playlist",
        "--quiet",
        "--no-warnings",
      ];
      if (convertToMp3) {
        args.push("-x", "--audio-format", "mp3", "--audio-quality", "192K");
      } else {
        args.push("-f", "ba");
      }

      const exitCode = await new Promise<number>((resolve) => {
        const proc = spawn("yt-dlp", args, { stdio: "ignore" });
        proc.on("close", (code) => resolve(code ?? 1));
        proc.on("error", () => resolve(1));
      });

      if (exitCode !== 0) {
        rmSync(outDir, { recursive: true, force: true });
        return NextResponse.json({ error: "Download failed" }, { status: 500 });
      }

      const files = readdirSync(outDir);
      if (files.length === 0) {
        rmSync(outDir, { recursive: true, force: true });
        return NextResponse.json({ error: "Downloaded file is empty" }, { status: 500 });
      }

      const downloadedFile = join(outDir, files[0]);
      const fileStream = createReadStream(downloadedFile);
      const chunks: Buffer[] = [];

      return new Promise<Response>((resolve) => {
        fileStream.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        fileStream.on("end", () => {
          const buffer = Buffer.concat(chunks);
          rmSync(outDir, { recursive: true, force: true });
          const ext = convertToMp3 ? "mp3" : "m4a";
          const ct = convertToMp3 ? "audio/mpeg" : "audio/mp4";
          const filename = safeFilename(track.name) + "." + ext;
          trackUsage({ userId, guestSessionId, guestIp, tool: "spotify" }).catch(() => {});
          resolve(
            new NextResponse(buffer, {
              status: 200,
              headers: {
                "Content-Type": ct,
                "Content-Disposition": `attachment; filename="${filename}"`,
              },
            })
          );
        });
        fileStream.on("error", () => {
          rmSync(outDir, { recursive: true, force: true });
          resolve(NextResponse.json({ error: "Failed to read file" }, { status: 500 }));
        });
      });
    }

    // Multiple tracks -> download each, tar.gz them
    const outDir = mkdtempSync(join(tmpdir(), "aivault-spotify-"));
    const results: { name: string; status: "done" | "failed"; error?: string }[] = [];

    const concurrency = 2;
    for (let i = 0; i < tracks.length; i += concurrency) {
      const batch = tracks.slice(i, i + concurrency);
      await Promise.all(
        batch.map(async (track) => {
          const query = `${track.name} ${track.artists.map((a) => a.name).join(" ")}`;
          const outTemplate = join(outDir, safeFilename(track.name) + ".%(ext)s");
          const args: string[] = [
            "ytsearch1:" + query,
            "-o", outTemplate,
            "--no-playlist",
            "--quiet",
            "--no-warnings",
          ];
          if (convertToMp3) {
            args.push("-x", "--audio-format", "mp3", "--audio-quality", "192K");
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

    const archivePath = join(tmpdir(), `aivault-spotify-${Date.now()}.tar.gz`);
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

    const fileStream = createReadStream(archivePath);
    const chunks: Buffer[] = [];

    return new Promise<Response>((resolve) => {
      fileStream.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      fileStream.on("end", () => {
        const buffer = Buffer.concat(chunks);
        rmSync(archivePath, { force: true });
        trackUsage({ userId, guestSessionId, guestIp, tool: "spotify" }).catch(() => {});
        resolve(
          new NextResponse(buffer, {
            status: 200,
            headers: {
              "Content-Type": "application/gzip",
              "Content-Disposition": `attachment; filename="playlist-${Date.now()}.tar.gz"`,
              "X-Download-Stats": JSON.stringify(stats),
            },
          })
        );
      });
      fileStream.on("error", () => {
        rmSync(archivePath, { force: true });
        resolve(NextResponse.json({ error: "Failed to read archive" }, { status: 500 }));
      });
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Download failed" }, { status: 500 });
  }
}
