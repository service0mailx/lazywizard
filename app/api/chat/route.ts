import { NextRequest, NextResponse } from "next/server";
import { fetchNoVerify } from "../_utils";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";

function generateSignature(): string {
  const kid = "36ccfe00-78fc-4cab-9c5b-5460b0c78513";
  const epoch = Math.floor(Date.now() / 1000).toString();
  const baseString = `${kid}${epoch}90`;
  const crypto = require("crypto");
  const signatureValue = crypto
    .createHash("sha256")
    .update(baseString)
    .digest("hex");
  return `Signature kid=${kid}&algorithm=sha256&timestamp=${epoch}&validity=90&userId=&value=${signatureValue}`;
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
    const { messages } = body;

    const headers: Record<string, string> = {
      Authorization: generateSignature(),
      "package-id": "starnest.aichat.aichatbot.assistant",
      "device-id": "web-client-001",
      isUserInAdMode: "false",
      "Content-Type": "application/json",
    };

    const baseUrl = "https://api-aichat.starnestsolution.com";
    const fallbackUrl = "https://api-akeyboard.starnestsolution.com";

    const payload = {
      model: body.model || "gpt-4o-2024-08-06",
      messages,
      isVip: false,
    };

    let res = await fetchNoVerify(`${baseUrl}/api/completions/v2`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    // If primary fails, try fallback
    let data: any = {};
    if (!res.ok && fallbackUrl) {
      const primaryData = await res.json().catch(() => ({}));
      // Only fallback for server errors, not client errors
      if (res.status >= 500 || primaryData.errorCode === "INTERNAL_EXCEPTION") {
        res = await fetchNoVerify(`${fallbackUrl}/api/completions/v2`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        });
      }
    }

    try {
      data = await res.json();
    } catch {
      return NextResponse.json(
        { error: "Backend returned an invalid response. Please try again." },
        { status: 502 }
      );
    }

    // If response is not ok after fallback, return a user-friendly error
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
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to process chat request" },
      { status: 500 }
    );
  }
}
