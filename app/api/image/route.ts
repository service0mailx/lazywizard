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
    const { prompt, width, height, seed } = body;

    const headers: Record<string, string> = {
      Authorization: generateSignature(),
      "package-id": "starnest.aichat.aichatbot.assistant",
      "device-id": "web-client-001",
      isUserInAdMode: "false",
      "Content-Type": "application/json",
    };

    const payload: any = {
      prompt,
      size: { width: width || 1024, height: height || 1024 },
      responseFormat: "b64",
    };
    if (seed) payload.seed = seed;

    const baseUrl = "https://api-aichat.starnestsolution.com";

    const res = await fetchNoVerify(`${baseUrl}/api/image-generator`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    let imageUrl = "";
    if (data.data && typeof data.data === "string" && data.data.length > 100) {
      imageUrl = `data:image/png;base64,${data.data}`;
    } else if (typeof data.data === "object" && data.data?.data) {
      imageUrl = `data:image/png;base64,${data.data.data}`;
    }

    await trackUsage({ userId, guestSessionId, guestIp, tool: "image", isAdmin });
    return NextResponse.json({ imageUrl, raw: data });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to generate image" },
      { status: 500 }
    );
  }
}
