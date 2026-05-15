import { NextRequest, NextResponse } from "next/server";
import { starnestFetch, getStarnestHeaders } from "@/lib/starnest";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";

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

    const body = await request.json();
    const { messages } = body;

    const headers = getStarnestHeaders({ "Content-Type": "application/json" });

    const payload = {
      model: body.model || "gpt-4o-2024-08-06",
      messages,
      isVip: false,
    };

    let res = await starnestFetch("/api/completions/v2", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      fallback: true,
      retryInternal: true,
    });

    let data: any = {};
    try {
      data = await res.json();
    } catch {
      return NextResponse.json(
        { error: "Backend returned an invalid response. Please try again." },
        { status: 502 }
      );
    }

    if (!res.ok) {
      const isInternal = data.errorCode === "INTERNAL_EXCEPTION" || data.error === "INTERNAL_EXCEPTION";
      return NextResponse.json(
        {
          error: isInternal
            ? "The AI service is temporarily unavailable. Please try again in a few moments."
            : data.message || data.error || "Request failed. Please try again.",
        },
        { status: res.status }
      );
    }

    let content = "";
    if (data.choices && data.choices[0]?.message?.content) {
      content = data.choices[0].message.content;
    } else if (data.data?.choices && data.data.choices[0]?.message?.content) {
      content = data.data.choices[0].message.content;
    } else if (data.output) {
      content = data.output;
    } else {
      content = JSON.stringify(data, null, 2);
    }

    await trackUsage({ userId, guestSessionId, guestIp, tool: "chat", isAdmin });
    return NextResponse.json({ content });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to process chat request" },
      { status: 500 }
    );
  }
}
