import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, subject, message } = body;

    if (!email || typeof email !== "string" || !message || typeof message !== "string") {
      return NextResponse.json({ error: "Email and message are required" }, { status: 400 });
    }

    // Log the contact request server-side
    console.log("[contact]", {
      name: name || "Anonymous",
      email,
      subject: subject || "General",
      message: message.slice(0, 500),
      timestamp: new Date().toISOString(),
    });

    // TODO: forward to email via nodemailer / SendGrid when configured
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed" }, { status: 500 });
  }
}
