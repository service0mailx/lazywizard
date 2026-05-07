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
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const apiFormData = new FormData();
    apiFormData.append("file", file);

    const headers: Record<string, string> = {
      Authorization: generateSignature(),
      "package-id": "starnest.aichat.aichatbot.assistant",
      "device-id": "web-client-001",
      isUserInAdMode: "false",
    };

    const baseUrl = "https://api-aichat.starnestsolution.com";

    const res = await fetch(`${baseUrl}/api/upload`, {
      method: "POST",
      headers,
      body: apiFormData,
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
        { error: data.message || data.error || `Backend error: ${res.status}`, raw: data },
        { status: res.status }
      );
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Upload API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to upload file" },
      { status: 500 }
    );
  }
}
