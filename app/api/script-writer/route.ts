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
      return NextResponse.json({ error: "Daily usage limit reached", usage: usageCheck }, { status: 429 });
    }

    const body = await request.json();
    const { topic, platform = "YouTube", duration = "5 minutes", tone = "Educational", audience = "general audience" } = body;
    if (!topic) return NextResponse.json({ error: "Topic is required" }, { status: 400 });

    const systemPrompt = `You are an expert video scriptwriter for content creators. Write a complete, production-ready video script.

Format the script with these exact labeled sections (use **bold** headers):
**[HOOK]** (first 15-30 seconds): Attention-grabbing opening that immediately hooks the viewer
**[INTRO]** (30-60 seconds): Brief introduction and what viewers will learn
**[SECTION 1]**: First main content block with key points
**[SECTION 2]**: Second content block (add more sections as needed for the duration)
**[OUTRO]**: Wrap-up and key takeaways
**[CTA]**: Clear call to action (like, subscribe, comment, etc.)

Include [B-ROLL: description] suggestions inline where visual context would help.
Keep the tone conversational and natural for speaking aloud.`;

    const userMessage = `Write a video script for:
Platform: ${platform}
Topic: ${topic}
Target Duration: ${duration}
Tone: ${tone}
Target Audience: ${audience}

Make it complete and ready to record.`;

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

    let script = "";
    if (data.choices?.[0]?.message?.content) script = data.choices[0].message.content;
    else if (data.data?.choices?.[0]?.message?.content) script = data.data.choices[0].message.content;
    else if (data.output) script = data.output;
    else script = JSON.stringify(data, null, 2);

    const wordCount = script.split(/\s+/).filter(Boolean).length;
    const estimatedMinutes = Math.round(wordCount / 130);

    await trackUsage({ userId, guestSessionId, guestIp, tool: "script-writer", isAdmin });
    return NextResponse.json({ script, wordCount, estimatedMinutes });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to generate script" }, { status: 500 });
  }
}
