import { NextRequest, NextResponse } from "next/server";
import { fetchNoVerify } from "../_utils";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";

function generateSignature(): string {
  const kid = "36ccfe00-78fc-4cab-9c5b-5460b0c78513";
  const epoch = Math.floor(Date.now() / 1000).toString();
  const crypto = require("crypto");
  const signatureValue = crypto
    .createHash("sha256")
    .update(`${kid}${epoch}90`)
    .digest("hex");
  return `Signature kid=${kid}&algorithm=sha256&timestamp=${epoch}&validity=90&userId=&value=${signatureValue}`;
}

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

    const headers: Record<string, string> = {
      Authorization: generateSignature(),
      "package-id": "starnest.aichat.aichatbot.assistant",
      "device-id": "web-client-001",
      isUserInAdMode: "false",
      "Content-Type": "application/json",
    };

    const payload = { url };
    const baseUrl = "https://api-aichat.starnestsolution.com";

    const res = await fetchNoVerify(`${baseUrl}/api/youtube/transcript`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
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
    console.error("Transcript API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch transcript" },
      { status: 500 }
    );
  }
}
