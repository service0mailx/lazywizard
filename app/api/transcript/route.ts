import { NextRequest, NextResponse } from "next/server";
import { starnestFetch, getStarnestHeaders } from "@/lib/starnest";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";
import { logger } from "@/lib/logger";

function formatTranscript(raw: any): string {
  if (typeof raw === "string") return raw;

  // Backend returns array of { text, start, duration }
  if (Array.isArray(raw)) {
    return raw
      .map(
        (item: any) =>
          `[${(item.start ?? 0).toFixed(2)}s] ${item.text ?? ""}`
      )
      .join("\n");
  }

  return JSON.stringify(raw, null, 2);
}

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
    const { url } = body;

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const headers = getStarnestHeaders({ "Content-Type": "application/json" });

    const payload = { url };

    const res = await starnestFetch("/api/youtube/transcript", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      fallback: true,
    });

    const responseText = await res.text();
    let data: any = {};
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      return NextResponse.json(
        { error: "Invalid response from backend", raw: responseText },
        { status: 502 }
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            data.message || data.error || `Backend error: ${res.status}`,
          raw: data,
        },
        { status: res.status }
      );
    }

    let transcript = "";
    if (typeof data === "string") {
      transcript = data;
    } else if (data.transcript) {
      transcript = formatTranscript(data.transcript);
    } else if (data.data?.transcript) {
      transcript = formatTranscript(data.data.transcript);
    } else if (data.output) {
      transcript = formatTranscript(data.output);
    } else if (data.data) {
      transcript = JSON.stringify(data.data, null, 2);
    } else {
      transcript = JSON.stringify(data, null, 2);
    }

    await trackUsage({ userId, guestSessionId, guestIp, tool: "transcript", isAdmin });
    return NextResponse.json({ transcript, raw: data });
  } catch (error: any) {
    logger.error("Transcript API error", { error });
    return NextResponse.json(
      { error: error.message || "Failed to fetch transcript" },
      { status: 500 }
    );
  }
}
