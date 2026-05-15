import { NextRequest, NextResponse } from "next/server";
import { starnestFetch, getStarnestHeaders } from "@/lib/starnest";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";
import { logger } from "@/lib/logger";

async function doSearch(query: string) {
  const headers = getStarnestHeaders({
    "Content-Type": "application/json",
    Accept: "application/json",
  });

  const payload = { q: query };

  const res = await starnestFetch("/api/search", {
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
  let body: any;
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

    body = await request.json();
    const { query } = body;

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const result = await doSearch(query);
    if (result.ok) {
      await trackUsage({ userId, guestSessionId, guestIp, tool: "search", isAdmin });
      return NextResponse.json(result.data);
    }

    return NextResponse.json(result.data, { status: result.status });
  } catch (error: any) {
    logger.error("Search API error", { error, query: body?.query });
    return NextResponse.json(
      { error: error.message || "Failed to perform search" },
      { status: 500 }
    );
  }
}
