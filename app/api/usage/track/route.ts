import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { trackUsage } from "@/lib/usage";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const { tool } = await request.json();

    const userId = session?.user?.id;
    const guestSessionId = request.headers.get("x-guest-session-id") || undefined;
    const guestIp = request.headers.get("x-forwarded-for") || undefined;

    const result = await trackUsage({ userId, guestSessionId, guestIp, tool });

    return NextResponse.json({ tool, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to track usage" },
      { status: 500 }
    );
  }
}
