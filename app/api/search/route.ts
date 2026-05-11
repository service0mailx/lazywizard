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

async function doSearch(baseUrl: string, query: string) {
  const headers: Record<string, string> = {
    Authorization: generateSignature(),
    "package-id": "starnest.aichat.aichatbot.assistant",
    "device-id": "web-client-001",
    isUserInAdMode: "false",
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const payload = { q: query };

  const res = await fetchNoVerify(`${baseUrl}/api/search`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const responseText = await res.text();
  let data: any = {};
  try {
    data = JSON.parse(responseText);
  } catch (e) {
    return {
      ok: false,
      status: res.status,
      data: { error: "Invalid response from backend", raw: responseText },
    };
  }

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      data: { error: data.message || data.error || `Backend error: ${res.status}`, raw: data },
    };
  }

  let results = "";
  const organic = data.data?.organic || data.organic;
  if (Array.isArray(organic)) {
    results = organic.map((r: any) => {
      return `${r.title || ""}\n${r.link || r.url || ""}\n${r.snippet || ""}`;
    }).join("\n\n---\n\n");
  } else if (data.results) {
    results = JSON.stringify(data.results, null, 2);
  } else if (data.data?.results) {
    results = JSON.stringify(data.data.results, null, 2);
  } else if (data.output) {
    results = data.output;
  } else if (typeof data === "string") {
    results = data;
  } else {
    results = JSON.stringify(data, null, 2);
  }

  return { ok: true, data: { results, raw: data } };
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
    const { query } = body;

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const primaryUrl = "https://api-aichat.starnestsolution.com";
    const fallbackUrl = "https://api-akeyboard.starnestsolution.com";

    const primary = await doSearch(primaryUrl, query);
    if (primary.ok) {
      await trackUsage({ userId, guestSessionId, guestIp, tool: "search", isAdmin });
      return NextResponse.json(primary.data);
    }

    // Fallback to secondary backend
    const fallback = await doSearch(fallbackUrl, query);
    if (fallback.ok) {
      await trackUsage({ userId, guestSessionId, guestIp, tool: "search", isAdmin });
      return NextResponse.json(fallback.data);
    }

    // Both failed — return primary error
    return NextResponse.json(primary.data, { status: primary.status });
  } catch (error: any) {
    console.error("Search API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to perform search" },
      { status: 500 }
    );
  }
}
