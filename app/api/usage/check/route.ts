import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkUsage } from "@/lib/usage";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const { tool } = await request.json();

    const userId = session?.user?.id;
    const tier = (session?.user?.plan as string) || "guest";
    const isAdmin = session?.user?.isAdmin ?? false;

    const guestSessionId = request.headers.get("x-guest-session-id") || undefined;
    const guestIp = request.headers.get("x-forwarded-for") || undefined;

    const result = await checkUsage({ userId, guestSessionId, guestIp, tier, isAdmin });

    return NextResponse.json({ tool, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to check usage" },
      { status: 500 }
    );
  }
}
