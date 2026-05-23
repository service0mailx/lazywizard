import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail, verificationEmailHtml } from "@/lib/email";

// Simple in-memory rate limit: 1 resend per email per 60s
const cooldowns = new Map<string, number>();

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: "Email required" }, { status: 400 });

    const now = Date.now();
    const last = cooldowns.get(email) ?? 0;
    if (now - last < 60_000) {
      return NextResponse.json({ error: "Please wait a minute before requesting another link." }, { status: 429 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return NextResponse.json({ error: "No account found for this email." }, { status: 404 });
    if (user.emailVerified) return NextResponse.json({ error: "This email is already verified." }, { status: 400 });

    // Delete any existing tokens for this email, then create a fresh one
    await prisma.verificationToken.deleteMany({ where: { identifier: email } });
    const token = randomBytes(32).toString("hex");
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const verifyUrl = `${process.env.NEXTAUTH_URL}/api/auth/verify-email?token=${token}`;
    await sendEmail({
      to: email,
      subject: "Verify your LazyWizard email",
      html: verificationEmailHtml(verifyUrl),
    });

    cooldowns.set(email, now);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Resend verification error:", err);
    return NextResponse.json({ error: "Failed to resend. Please try again." }, { status: 500 });
  }
}
