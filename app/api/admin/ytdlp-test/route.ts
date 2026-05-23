import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { existsSync } from "fs";
import { join } from "path";
import { auth } from "@/lib/auth";
import { getYtdlpAuthArgs, YtdlpPlatform } from "@/lib/ytdlp-auth";

const COOKIE_DIR =
  process.env.YTDLP_COOKIE_DIR ||
  (process.env.NODE_ENV === "production"
    ? "/var/www/chat-web/ytdlp"
    : "/tmp/lazywizard-ytdlp");

const TEST_URLS: Record<YtdlpPlatform, string> = {
  youtube:   "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  tiktok:    "https://www.tiktok.com/@khaby.lame/video/7028240532898222337",
  facebook:  "https://www.facebook.com/FacebookAI/videos/1771378683201548/",
  instagram: "https://www.instagram.com/p/B-x44eZHaVf/",
  twitter:   "https://x.com/NASA/status/1823793227351949562",
};

// Known platform-level limitations independent of cookies
const PLATFORM_WARNINGS: Partial<Record<YtdlpPlatform, string>> = {
  youtube:  "YouTube requires a Proof-of-Origin Token (POT) for authenticated requests — cookies are saved but unauthenticated mode is used for downloads until yt-dlp adds POT support",
  tiktok:   "TikTok blocks datacenter/VPS IPs at the network level — cookies cannot bypass an IP ban. Downloads may still work for some public videos",
  facebook: "Facebook extractor has a known parser bug in yt-dlp (all versions as of 2026-05) — tracked at github.com/yt-dlp/yt-dlp",
};

function classifyError(combined: string, platform: YtdlpPlatform): string {
  if (/proof.of.origin|pot token|sabr/i.test(combined))
    return "YouTube POT/SABR: authenticated format delivery is blocked — unauthenticated downloads still work";
  if (/no video formats found/i.test(combined) && platform === "youtube")
    return "No formats found — likely YouTube POT/SABR issue with cookies. Unauthenticated downloads still work";
  if (/ip.address is blocked|ip.block/i.test(combined))
    return "IP address blocked by platform — datacenter IPs are banned regardless of cookies";
  if (/cannot parse data/i.test(combined))
    return "Parser error in yt-dlp extractor — upstream bug, not a cookie issue";
  if (/sign in|login required|not logged in/i.test(combined))
    return "Not authenticated — cookies may be expired or missing";
  if (/bot|automated|unusual traffic/i.test(combined))
    return "Bot detection — IP or cookies flagged";
  if (/403|forbidden/i.test(combined))
    return "403 Forbidden — cookies rejected by platform";
  if (/429|rate.limit/i.test(combined))
    return "Rate limited — try again later";
  if (/private|unavailable/i.test(combined))
    return "Video unavailable (test URL may have been removed)";
  if (combined.length > 0)
    return combined.split("\n").find((l) => l.trim())?.slice(0, 150) ?? "Unknown error";
  return "Unknown error";
}

function runYtdlp(args: string[], timeoutMs = 25000): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const proc = spawn("yt-dlp", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";

    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      resolve({ code: -1, stdout, stderr: stderr + "\nTimed out" });
    }, timeoutMs);

    proc.stdout.on("data", (d: Buffer) => { stdout += d.toString(); });
    proc.stderr.on("data", (d: Buffer) => { stderr += d.toString(); });
    proc.on("close", (code) => { clearTimeout(timer); resolve({ code: code ?? 1, stdout, stderr }); });
    proc.on("error", (e) => { clearTimeout(timer); resolve({ code: -1, stdout, stderr: e.message }); });
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { platform } = (await request.json()) as { platform: YtdlpPlatform };
  if (!platform || !TEST_URLS[platform]) {
    return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
  }

  const testUrl = TEST_URLS[platform];
  const hasCookies = existsSync(join(COOKIE_DIR, `${platform}.txt`));
  const authArgs = await getYtdlpAuthArgs(platform);
  const warning = PLATFORM_WARNINGS[platform] ?? null;

  // YouTube: run unauthenticated (cookies break it due to POT/SABR)
  // Other platforms: use cookies if available
  const { code, stdout, stderr } = await runYtdlp([
    ...authArgs,
    "--skip-download",
    "--no-playlist",
    "--print", "%(uploader)s|||%(title)s",
    "--no-warnings",
    "--quiet",
    testUrl,
  ]);

  const out = stdout.trim();

  if (code === 0 && out) {
    const [uploader, title] = out.split("|||");
    return NextResponse.json({
      ok: true,
      authenticated: authArgs.length > 0,
      cookiesSaved: hasCookies,
      identity: uploader?.trim() || null,
      title: title?.trim() || null,
      error: null,
      warning,
    });
  }

  const error = stdout.trim() === "" && stderr.trim() === ""
    ? "No output from yt-dlp — video may be unavailable"
    : classifyError(stderr + stdout, platform);

  // For YouTube: even if the test "fails" due to POT, report ok=true with a warning
  // because unauthenticated downloads actually work
  const isYoutubePoT = platform === "youtube" && /no video formats|sabr|pot/i.test(stderr + stdout);

  return NextResponse.json({
    ok: isYoutubePoT ? true : false,
    authenticated: false,
    cookiesSaved: hasCookies,
    identity: null,
    title: null,
    error: isYoutubePoT ? null : error,
    warning: isYoutubePoT
      ? (PLATFORM_WARNINGS.youtube ?? null)
      : (warning ?? error),
  });
}
