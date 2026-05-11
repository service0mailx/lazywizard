import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getTodayUsage, checkUsage } from "@/lib/usage";

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const today = await getTodayUsage(userId);
    const limit = await checkUsage({ userId, tier: session.user.plan || "free", isAdmin: session.user.isAdmin ?? false });

    return NextResponse.json({
      ...today,
      limit: limit.limit,
      remaining: limit.remaining,
      tier: limit.tier,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch usage" },
      { status: 500 }
    );
  }
}
