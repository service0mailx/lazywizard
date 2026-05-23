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
    const { prompt, negativePrompt, width, height, seed } = body;

    const headers = getStarnestHeaders({ "Content-Type": "application/json" });

    const payload: any = {
      prompt,
      size: { width: width || 1024, height: height || 1024 },
      responseFormat: "b64",
    };
    if (seed) payload.seed = seed;
    if (negativePrompt) payload.negativePrompt = negativePrompt;

    const res = await starnestFetch("/api/image-generator", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      fallback: true,
      retryInternal: true,
    });

    const data = await res.json();

    if (!res.ok) {
      const msg = data.error || data.message || `Image API error (${res.status})`;
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    let imageUrl = "";
    if (data.data && typeof data.data === "string" && data.data.length > 100) {
      imageUrl = `data:image/png;base64,${data.data}`;
    } else if (typeof data.data === "object" && data.data?.data) {
      imageUrl = `data:image/png;base64,${data.data.data}`;
    } else if (typeof data.url === "string") {
      imageUrl = data.url;
    } else if (typeof data.imageUrl === "string") {
      imageUrl = data.imageUrl;
    }

    if (!imageUrl) {
      return NextResponse.json(
        { error: "No image in response", raw: data },
        { status: 502 }
      );
    }

    await trackUsage({ userId, guestSessionId, guestIp, tool: "image", isAdmin });
    return NextResponse.json({ imageUrl });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to generate image" },
      { status: 500 }
    );
  }
}
