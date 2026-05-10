import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { createReadStream, rmSync, readdirSync } from "fs";
import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";

interface DownloadBody {
  url: string;
  format?: "mp4" | "mp3" | "best";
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

    const body = (await request.json()) as DownloadBody;
    const { url, format = "best" } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const outDir = mkdtempSync(join(tmpdir(), "aivault-media-"));
    const outTemplate = join(outDir, "%(title)s.%(ext)s");

    // Determine yt-dlp arguments based on format
    const args: string[] = [
      url,
      "--no-playlist",
      "--quiet",
      "--no-warnings",
      "-o", outTemplate,
    ];

    if (format === "mp3") {
      args.push("-x", "--audio-format", "mp3", "--audio-quality", "192K");
    } else if (format === "mp4") {
      args.push("-f", "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4] / bv*+ba/b");
    } else {
      args.push("-f", "bv*+ba/b");
    }

    await new Promise<void>((resolve, reject) => {
      const proc = spawn("yt-dlp", args, { stdio: "ignore" });
      proc.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`yt-dlp exited with code ${code}`));
      });
      proc.on("error", (err) => reject(err));
    });

    // Find the downloaded file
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

        const ct = format === "mp3" ? "audio/mpeg" : "video/mp4";
        const ext = format === "mp3" ? "mp3" : "mp4";
        trackUsage({ userId, guestSessionId, guestIp, tool: "download" }).catch(() => {});
        resolve(
          new NextResponse(buffer, {
            status: 200,
            headers: {
              "Content-Type": ct,
              "Content-Disposition": `attachment; filename="download.${ext}"`,
            },
          })
        );
      });
      fileStream.on("error", () => {
        rmSync(outDir, { recursive: true, force: true });
        resolve(NextResponse.json({ error: "Failed to read downloaded file" }, { status: 500 }));
      });
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Download failed" },
      { status: 500 }
    );
  }
}
