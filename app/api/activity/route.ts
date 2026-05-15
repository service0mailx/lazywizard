import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    const guestSessionId = request.headers.get("x-guest-session-id") || undefined;

    if (!userId && !guestSessionId) {
      return NextResponse.json({ activities: [] });
    }

    const activities = await prisma.activity.findMany({
      where: userId ? { userId } : { guestSessionId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ activities });
  } catch (error) {
    logger.error("Activity GET error", { error });
    return NextResponse.json(
      { error: "Failed to fetch activities" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    const guestSessionId = request.headers.get("x-guest-session-id") || undefined;
    const guestIp = request.headers.get("x-forwarded-for") || undefined;

    const body = await request.json();
    const { type, label, tag } = body;

    if (!type || !label) {
      return NextResponse.json(
        { error: "Type and label are required" },
        { status: 400 }
      );
    }

    const activity = await prisma.activity.create({
      data: {
        userId: userId || null,
        guestSessionId: guestSessionId || null,
        guestIp: guestIp || null,
        type,
        label,
        tag: tag || type,
      },
    });

    return NextResponse.json({ activity });
  } catch (error) {
    logger.error("Activity POST error", { error });
    return NextResponse.json(
      { error: "Failed to create activity" },
      { status: 500 }
    );
  }
}
