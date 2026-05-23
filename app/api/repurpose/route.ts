import { NextRequest, NextResponse } from "next/server";
import { starnestFetch, getStarnestHeaders } from "@/lib/starnest";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";

const PLATFORM_LABELS: Record<string, string> = {
  twitter_thread: "Twitter/X Thread",
  instagram: "Instagram Caption",
  linkedin: "LinkedIn Post",
  youtube_description: "YouTube Description",
  tiktok: "TikTok Caption",
  email: "Email Newsletter",
};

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
      return NextResponse.json({ error: "Daily usage limit reached", usage: usageCheck }, { status: 429 });
    }

    const body = await request.json();
    const { content, platforms } = body;
    if (!content?.trim()) return NextResponse.json({ error: "Content is required" }, { status: 400 });
    if (!platforms?.length) return NextResponse.json({ error: "Select at least one platform" }, { status: 400 });

    const platformGuides = platforms.map((p: string) => {
      const guides: Record<string, string> = {
        twitter_thread: "Twitter/X Thread: numbered tweets (1/, 2/, etc.), max 280 chars each, conversational, end with engagement question or CTA",
        instagram: "Instagram Caption: hook first line, 2200 char max, line breaks for readability, 20-30 relevant hashtags at the end",
        linkedin: "LinkedIn Post: professional tone, thought leadership angle, 1300 chars optimal, 3-5 hashtags, start with a bold hook",
        youtube_description: "YouTube Description: keywords in first 200 chars, structured with timestamps if relevant, 5000 char max, add a links/resources section",
        tiktok: "TikTok Caption: ultra-short hook on first line, 150 chars max caption, 3-5 trending hashtags, direct CTA",
        email: "Email Newsletter: start with 'Subject: [subject line]', then full body, professional but friendly, clear sections with headers",
      };
      return guides[p] || p;
    }).join("\n");

    const systemPrompt = `You are a social media expert who repurposes content for multiple platforms.

For each platform requested, output the content with this EXACT header format (including the === delimiters):
=== PLATFORM_KEY ===

Then the content for that platform.

Platform-specific guidelines:
${platformGuides}

IMPORTANT: Use the exact platform keys as headers: ${platforms.join(", ")}
Separate each platform's content with a blank line after the content before the next === header.`;

    const userMessage = `Repurpose this content for the following platforms: ${platforms.join(", ")}

CONTENT:
${content}`;

    const headers = getStarnestHeaders({ "Content-Type": "application/json" });
    const res = await starnestFetch("/api/completions/v2", {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: "gpt-4o-2024-08-06",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        isVip: false,
      }),
      fallback: true,
      retryInternal: true,
    });

    let data: any = {};
    try { data = await res.json(); } catch {
      return NextResponse.json({ error: "Backend returned invalid response" }, { status: 502 });
    }
    if (!res.ok) {
      return NextResponse.json({ error: data.message || data.error || "Request failed" }, { status: res.status });
    }

    let rawOutput = "";
    if (data.choices?.[0]?.message?.content) rawOutput = data.choices[0].message.content;
    else if (data.data?.choices?.[0]?.message?.content) rawOutput = data.data.choices[0].message.content;
    else if (data.output) rawOutput = data.output;
    else rawOutput = JSON.stringify(data, null, 2);

    // Parse === PLATFORM_KEY === sections
    const results: { platform: string; label: string; content: string; charCount: number }[] = [];
    const sections = rawOutput.split(/===\s*(\w+)\s*===/);
    for (let i = 1; i < sections.length; i += 2) {
      const key = sections[i].trim();
      const content = sections[i + 1]?.trim() || "";
      if (platforms.includes(key)) {
        results.push({
          platform: key,
          label: PLATFORM_LABELS[key] || key,
          content,
          charCount: content.length,
        });
      }
    }

    // If parsing failed, return raw
    if (results.length === 0) {
      results.push({ platform: "output", label: "Output", content: rawOutput, charCount: rawOutput.length });
    }

    await trackUsage({ userId, guestSessionId, guestIp, tool: "repurpose", isAdmin });
    return NextResponse.json({ results });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to repurpose content" }, { status: 500 });
  }
}
