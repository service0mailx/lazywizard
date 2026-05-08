import { NextRequest, NextResponse } from "next/server";
import { fetchNoVerify } from "../_utils";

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

    if (!res.ok && fallbackUrl) {
      res = await fetchNoVerify(`${fallbackUrl}/api/completions/v2`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
    }

    const data = await res.json();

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

    return NextResponse.json({ content });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to process chat request" },
      { status: 500 }
    );
  }
}
