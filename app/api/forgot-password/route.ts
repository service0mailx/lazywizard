import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { sendEmail } from "@/lib/email";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    // Always return success to prevent email enumeration
    if (!user) return NextResponse.json({ success: true });

    const token = crypto.randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: token, resetTokenExpiry: expiry },
    });

    const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${token}`;

    await sendEmail({
      to: email,
      subject: "Reset your LazyWizard password",
      html: `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#0b0f19;font-family:sans-serif;">
  <div style="max-width:480px;margin:40px auto;padding:32px;background:#111827;border-radius:16px;border:1px solid rgba(255,255,255,0.08);">
    <div style="text-align:center;margin-bottom:28px;">
      <div style="display:inline-flex;width:52px;height:52px;background:linear-gradient(135deg,#8b5cf6,#2563eb);border-radius:14px;align-items:center;justify-content:center;font-size:26px;margin-bottom:12px;">⚡</div>
      <h1 style="color:#f1f5f9;margin:0 0 4px;font-size:22px;font-weight:700;">LazyWizard</h1>
      <p style="color:#94a3b8;margin:0;font-size:14px;">Password Reset Request</p>
    </div>
    <p style="color:#cbd5e1;font-size:15px;line-height:1.6;margin-bottom:8px;">
      We received a request to reset the password for your account.
    </p>
    <p style="color:#94a3b8;font-size:13px;margin-bottom:28px;">
      Click the button below to choose a new password. This link expires in <strong style="color:#e2e8f0;">1 hour</strong>.
    </p>
    <div style="text-align:center;margin-bottom:28px;">
      <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#8b5cf6,#2563eb);color:#fff;padding:14px 36px;border-radius:12px;text-decoration:none;font-weight:700;font-size:16px;">
        Reset My Password
      </a>
    </div>
    <p style="color:#475569;font-size:12px;line-height:1.6;text-align:center;">
      If you didn&apos;t request this, you can safely ignore this email.<br/>Your password will not change.
    </p>
  </div>
</body>
</html>`,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
