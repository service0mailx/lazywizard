import { prisma } from "./prisma";
import { PLAN_LIMITS } from "./plans";

export const TIERS = {
  guest: { limit: PLAN_LIMITS.guest },
  free: { limit: PLAN_LIMITS.free },
  pro: { limit: PLAN_LIMITS.pro },
  lifetime: { limit: PLAN_LIMITS.lifetime },
};

export type ToolType = "chat" | "image" | "image-tools" | "transcript" | "download" | "spotify" | "search" | "upload" | "video-converter" | "document-converter" | "subtitle" | "script-writer" | "repurpose" | "vocal-remover";

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function hashIp(ip: string): string {
  return ip.replace(/\.\d+$/, ".0");
}

export async function checkUsage({
  userId,
  guestSessionId,
  guestIp,
  tier = "guest",
  isAdmin = false,
}: {
  userId?: string;
  guestSessionId?: string;
  guestIp?: string;
  tier?: string;
  isAdmin?: boolean;
}) {
  if (isAdmin) {
    return { allowed: true, remaining: Infinity, limit: Infinity, tier: "admin", used: 0 };
  }

  const today = getToday();
  let effectiveTier = tier;
  let effectiveLimit = TIERS[tier as keyof typeof TIERS]?.limit ?? TIERS.guest.limit;

  if (userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true, planExpiresAt: true, customLimit: true },
    });
    if (user) {
      if (user.planExpiresAt && new Date(user.planExpiresAt) < new Date()) {
        effectiveTier = "free";
        effectiveLimit = TIERS.free.limit;
      } else {
        effectiveTier = user.plan;
        effectiveLimit = TIERS[user.plan as keyof typeof TIERS]?.limit ?? TIERS.guest.limit;
      }
      if (user.customLimit !== null && user.customLimit !== undefined) {
        effectiveLimit = user.customLimit;
      }
    }
  }

  let count = 0;

  if (userId) {
    count = await prisma.usageLog.count({
      where: { userId, date: today },
    });
  } else if (guestSessionId) {
    count = await prisma.usageLog.count({
      where: { guestSessionId, date: today },
    });
  } else if (guestIp) {
    const hashedIp = hashIp(guestIp);
    count = await prisma.usageLog.count({
      where: { guestIp: hashedIp, date: today },
    });
  }

  return {
    allowed: count < effectiveLimit,
    remaining: Math.max(0, effectiveLimit - count),
    limit: effectiveLimit,
    tier: effectiveTier,
    used: count,
  };
}

export async function trackActivity({
  userId,
  guestSessionId,
  guestIp,
  type,
  label,
  tag,
}: {
  userId?: string;
  guestSessionId?: string;
  guestIp?: string;
  type: ToolType;
  label: string;
  tag: string;
}) {
  await prisma.activity.create({
    data: {
      userId: userId || null,
      guestSessionId: guestSessionId || null,
      guestIp: guestIp ? hashIp(guestIp) : null,
      type,
      label,
      tag,
    },
  });
}

export async function trackUsage({
  userId,
  guestSessionId,
  guestIp,
  tool,
  isAdmin = false,
}: {
  userId?: string;
  guestSessionId?: string;
  guestIp?: string;
  tool: ToolType;
  isAdmin?: boolean;
}) {
  if (isAdmin) {
    return { allowed: true, remaining: Infinity, limit: Infinity, tier: "admin", used: 0 };
  }

  const today = getToday();
  const hashedIp = guestIp ? hashIp(guestIp) : null;

  await prisma.usageLog.create({
    data: {
      userId: userId || null,
      guestSessionId: guestSessionId || null,
      guestIp: hashedIp,
      tool,
      date: today,
    },
  });

  return checkUsage({ userId, guestSessionId, guestIp, isAdmin });
}

export async function getTodayUsage(userId: string) {
  const today = getToday();

  const logs = await prisma.usageLog.findMany({
    where: { userId, date: today },
    select: { tool: true },
  });

  const byTool: Record<string, number> = {};
  logs.forEach((log) => {
    byTool[log.tool] = (byTool[log.tool] || 0) + 1;
  });

  return {
    total: logs.length,
    byTool,
  };
}
