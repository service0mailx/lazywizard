import nodemailer from "nodemailer";
import { prisma } from "./prisma";

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

async function getEmailConfig() {
  const keys = ["emailProvider", "smtpHost", "smtpPort", "smtpUser", "smtpPass", "emailFrom", "resendApiKey"];
  const rows = await prisma.siteConfig.findMany({ where: { key: { in: keys } } });
  const cfg = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    provider: cfg.emailProvider || process.env.EMAIL_PROVIDER || "smtp",
    smtp: {
      host: cfg.smtpHost || process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(cfg.smtpPort || process.env.SMTP_PORT || "587"),
      user: cfg.smtpUser || process.env.SMTP_USER || "",
      pass: cfg.smtpPass || process.env.SMTP_PASS || "",
    },
    from: cfg.emailFrom || process.env.EMAIL_FROM || "LazyWizard <noreply@lazywizard.app>",
    resendApiKey: cfg.resendApiKey || process.env.RESEND_API_KEY || "",
  };
}

export async function sendEmail({ to, subject, html }: EmailOptions) {
  const config = await getEmailConfig();

  if (config.provider === "resend") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: config.from, to, subject, html }),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Resend error: ${err}`);
    }
  } else {
    const transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
    await transporter.sendMail({ from: config.from, to, subject, html });
  }
}

export function verificationEmailHtml(verifyUrl: string, siteName = "LazyWizard") {
  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#0b0f19;font-family:sans-serif;">
  <div style="max-width:480px;margin:40px auto;padding:32px;background:#111827;border-radius:16px;border:1px solid rgba(255,255,255,0.08);">
    <div style="text-align:center;margin-bottom:28px;">
      <div style="display:inline-flex;width:52px;height:52px;background:linear-gradient(135deg,#8b5cf6,#2563eb);border-radius:14px;align-items:center;justify-content:center;font-size:26px;margin-bottom:12px;">⚡</div>
      <h1 style="color:#f1f5f9;margin:0 0 4px;font-size:22px;font-weight:700;">${siteName}</h1>
      <p style="color:#94a3b8;margin:0;font-size:14px;">Verify your email address</p>
    </div>
    <p style="color:#cbd5e1;font-size:15px;line-height:1.6;margin-bottom:28px;">
      Thanks for signing up! Click the button below to verify your email and activate your account.
    </p>
    <div style="text-align:center;margin-bottom:28px;">
      <a href="${verifyUrl}" style="display:inline-block;background:linear-gradient(135deg,#8b5cf6,#2563eb);color:#fff;padding:14px 36px;border-radius:12px;text-decoration:none;font-weight:700;font-size:16px;letter-spacing:0.01em;">
        Verify My Email
      </a>
    </div>
    <p style="color:#475569;font-size:12px;line-height:1.6;text-align:center;">
      This link expires in 24 hours.<br/>If you didn&apos;t create a ${siteName} account, you can safely ignore this email.
    </p>
  </div>
</body>
</html>`;
}
