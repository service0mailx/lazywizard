import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { flushCookieFile, YtdlpPlatform, getYtdlpConfig } from "@/lib/ytdlp-auth";
import { existsSync, unlinkSync } from "fs";
import { join } from "path";

const COOKIE_DIR =
  process.env.YTDLP_COOKIE_DIR ||
  (process.env.NODE_ENV === "production"
    ? "/var/www/chat-web/ytdlp"
    : "/tmp/lazywizard-ytdlp");

const ALLOWED_KEYS = new Set([
  "ytdlp_cookies_youtube",
  "ytdlp_cookies_tiktok",
  "ytdlp_cookies_facebook",
  "ytdlp_cookies_instagram",
  "ytdlp_cookies_twitter",
  "ytdlp_username_facebook",
  "ytdlp_password_facebook",
  "ytdlp_username_instagram",
  "ytdlp_password_instagram",
  "ytdlp_sleep_interval",
  "ytdlp_rate_limit",
]);

const PLATFORMS: YtdlpPlatform[] = ["youtube", "tiktok", "facebook", "instagram", "twitter"];

export async function GET() {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const config = await getYtdlpConfig();
  // Include configured status per platform
  const status: Record<string, { hasCookies: boolean; hasCredentials: boolean }> = {};
  for (const p of PLATFORMS) {
    status[p] = {
      hasCookies: existsSync(join(COOKIE_DIR, `${p}.txt`)),
      hasCredentials:
        !!(config[`ytdlp_username_${p}`]) && config[`ytdlp_password_${p}`] === "***",
    };
  }
  return NextResponse.json({ config, status });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const errors: string[] = [];
  const flushed: string[] = [];

  for (const [key, value] of Object.entries(body)) {
    if (!ALLOWED_KEYS.has(key)) continue;
    if (typeof value !== "string") continue;

    if (value === "") {
      // Empty = delete
      await prisma.siteConfig.deleteMany({ where: { key } });
      // If it's a cookie key, also remove the cookie file
      if (key.startsWith("ytdlp_cookies_")) {
        const platform = key.replace("ytdlp_cookies_", "") as YtdlpPlatform;
        const cookiePath = join(COOKIE_DIR, `${platform}.txt`);
        if (existsSync(cookiePath)) {
          try { unlinkSync(cookiePath); } catch { /* ignore */ }
        }
      }
    } else {
      // Don't overwrite password if value is the mask
      if (key.startsWith("ytdlp_password_") && value === "***") continue;

      await prisma.siteConfig.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });

      // If it's a cookie key, flush to disk
      if (key.startsWith("ytdlp_cookies_")) {
        const platform = key.replace("ytdlp_cookies_", "") as YtdlpPlatform;
        try {
          await flushCookieFile(platform);
          flushed.push(platform);
        } catch (e: any) {
          errors.push(`Failed to write cookie file for ${platform}: ${e.message}`);
        }
      }
    }
  }

  return NextResponse.json({ success: true, flushed, errors });
}
