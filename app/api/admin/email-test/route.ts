import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { sendEmail } from "@/lib/email";

export async function POST() {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await sendEmail({
      to: session.user.email!,
      subject: "LazyWizard — Test Email",
      html: `<div style="font-family:sans-serif;padding:24px;background:#0b0f19;color:#e2e8f0;border-radius:12px;">
        <h2 style="color:#f1f5f9;">✅ Email is working!</h2>
        <p>Your LazyWizard email configuration is set up correctly.</p>
        <p style="color:#64748b;font-size:12px;">Sent to: ${session.user.email}</p>
      </div>`,
    });
    return NextResponse.json({ success: true, message: `Test email sent to ${session.user.email}` });
  } catch (err: any) {
    console.error("Email test failed:", err);
    return NextResponse.json({ success: false, message: err?.message || "Failed to send" }, { status: 500 });
  }
}
