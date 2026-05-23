import { prisma } from "@/lib/prisma";
import { writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";

export type YtdlpPlatform = "youtube" | "tiktok" | "facebook" | "instagram" | "twitter";

const COOKIE_DIR =
  process.env.YTDLP_COOKIE_DIR ||
  (process.env.NODE_ENV === "production"
    ? "/var/www/chat-web/ytdlp"
    : "/tmp/lazywizard-ytdlp");

export function detectPlatform(url: string): YtdlpPlatform {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("youtube") || host === "youtu.be") return "youtube";
    if (host.includes("tiktok")) return "tiktok";
    if (host.includes("instagram")) return "instagram";
    if (host.includes("facebook") || host === "fb.watch") return "facebook";
    if (host.includes("twitter") || host === "x.com") return "twitter";
  } catch {
    // ignore
  }
  return "youtube";
}

function ensureCookieDir() {
  if (!existsSync(COOKIE_DIR)) {
    mkdirSync(COOKIE_DIR, { recursive: true, mode: 0o700 });
  }
}

/** Write platform cookie file from DB value. Called by admin save, not per-request. */
export async function flushCookieFile(platform: YtdlpPlatform): Promise<string | null> {
  const row = await prisma.siteConfig.findUnique({
    where: { key: `ytdlp_cookies_${platform}` },
  });
  if (!row?.value?.trim()) return null;

  ensureCookieDir();
  const filePath = join(COOKIE_DIR, `${platform}.txt`);
  writeFileSync(filePath, row.value.trim() + "\n", { mode: 0o600 });
  return filePath;
}

/**
 * Returns yt-dlp auth arguments for the given platform.
 * Cookie files are expected to already exist on disk (written by admin save).
 * Falls back to username/password if no cookie file.
 * Returns [] if nothing configured.
 *
 * NOTE: YouTube cookies are intentionally skipped. As of 2025, YouTube requires
 * a Proof-of-Origin Token (POT) for all authenticated requests and forces SABR
 * streaming, which yt-dlp cannot yet satisfy. Injecting YouTube cookies causes
 * "No video formats found" — unauthenticated downloads work reliably instead.
 */
export async function getYtdlpAuthArgs(platform: YtdlpPlatform): Promise<string[]> {
  // YouTube cookies break downloads due to POT/SABR — skip entirely
  if (platform === "youtube") return [];

  // 1. Check cookie file on disk first
  const cookiePath = join(COOKIE_DIR, `${platform}.txt`);
  if (existsSync(cookiePath)) {
    return ["--cookies", cookiePath];
  }

  // 2. Fallback: username + password (supported for facebook, instagram)
  if (platform === "facebook" || platform === "instagram") {
    const [uRow, pRow] = await Promise.all([
      prisma.siteConfig.findUnique({ where: { key: `ytdlp_username_${platform}` } }),
      prisma.siteConfig.findUnique({ where: { key: `ytdlp_password_${platform}` } }),
    ]);
    if (uRow?.value && pRow?.value) {
      return ["-u", uRow.value, "-p", pRow.value];
    }
  }

  return [];
}

/** Returns all ytdlp_ config keys, passwords masked. */
export async function getYtdlpConfig(): Promise<Record<string, string>> {
  const rows = await prisma.siteConfig.findMany({
    where: { key: { startsWith: "ytdlp_" } },
  });
  const result: Record<string, string> = {};
  for (const row of rows) {
    const isPassword = row.key.startsWith("ytdlp_password_");
    result[row.key] = isPassword ? "***" : row.value;
  }
  return result;
}

/** Returns extra yt-dlp rate/sleep args from config. */
export async function getYtdlpRateLimitArgs(): Promise<string[]> {
  const rows = await prisma.siteConfig.findMany({
    where: { key: { in: ["ytdlp_sleep_interval", "ytdlp_rate_limit"] } },
  });
  const cfg = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const args: string[] = [];
  if (cfg.ytdlp_sleep_interval) args.push("--sleep-requests", cfg.ytdlp_sleep_interval);
  if (cfg.ytdlp_rate_limit) args.push("--limit-rate", cfg.ytdlp_rate_limit);
  return args;
}
