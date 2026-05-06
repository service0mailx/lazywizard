import { NextRequest, NextResponse } from "next/server";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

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
    const body = await request.json();
    const { query } = body;

    const headers: Record<string, string> = {
      Authorization: generateSignature(),
      "package-id": "starnest.aichat.aichatbot.assistant",
      "device-id": "web-client-001",
      isUserInAdMode: "false",
      "Content-Type": "application/json",
    };

    const payload = { query };
    const baseUrl = "https://api-aichat.starnestsolution.com";

    const res = await fetch(`${baseUrl}/api/search`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    let results = "";
    if (data.results) {
      results = JSON.stringify(data.results, null, 2);
    } else if (data.data?.results) {
      results = JSON.stringify(data.data.results, null, 2);
    } else if (data.output) {
      results = data.output;
    }

    return NextResponse.json({ results, raw: data });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to perform search" },
      { status: 500 }
    );
  }
}
