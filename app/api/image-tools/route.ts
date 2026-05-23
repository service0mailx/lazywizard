import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage, trackActivity } from "@/lib/usage";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    const tier = (session?.user?.plan as string) || "guest";
    const isAdmin = session?.user?.isAdmin ?? false;
    const guestSessionId = request.headers.get("x-guest-session-id") || undefined;
    const guestIp = request.headers.get("x-forwarded-for") || undefined;

    const usageCheck = await checkUsage({ userId, guestSessionId, guestIp, tier, isAdmin });
    if (!usageCheck.allowed) {
      return NextResponse.json(
        { error: "Daily usage limit reached", usage: usageCheck },
        { status: 429 }
      );
    }

    const { label = "Image processed" } = await request.json();

    await trackUsage({ userId, guestSessionId, guestIp, tool: "image-tools", isAdmin });
    trackActivity({ userId, guestSessionId, guestIp, type: "image-tools", label, tag: "Image Tools" }).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed" }, { status: 500 });
  }
}
