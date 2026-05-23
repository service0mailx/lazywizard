import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, subject, message } = body;

    if (!email?.trim() || !message?.trim()) {
      return NextResponse.json({ error: "Email and message are required" }, { status: 400 });
    }

    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || request.headers.get("x-real-ip")
      || null;

    await prisma.contactMessage.create({
      data: {
        name: name?.trim() || null,
        email: email.trim(),
        subject: subject?.trim() || "General",
        message: message.trim(),
        ipAddress,
      },
    });

    // Optional: send SMTP notification to admin
    try {
      const smtpRows = await prisma.siteConfig.findMany({
        where: { key: { in: ["smtp_host", "smtp_port", "smtp_user", "smtp_pass", "smtp_from", "smtp_to"] } },
      });
      const smtp = Object.fromEntries(smtpRows.map((r) => [r.key, r.value]));

      if (smtp.smtp_host && smtp.smtp_user && smtp.smtp_pass) {
        const nodemailer = await import("nodemailer");
        const transport = nodemailer.default.createTransport({
          host: smtp.smtp_host,
          port: parseInt(smtp.smtp_port || "587"),
          secure: smtp.smtp_port === "465",
          auth: { user: smtp.smtp_user, pass: smtp.smtp_pass },
        });
        await transport.sendMail({
          from: smtp.smtp_from || smtp.smtp_user,
          to: smtp.smtp_to || smtp.smtp_user,
          subject: `[LazyWizard Contact] ${subject || "General"} — ${email}`,
          text: `From: ${name || "Anonymous"} <${email}>\nSubject: ${subject}\n\n${message}`,
        });
      }
    } catch {
      // SMTP optional — silently ignore failures
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed" }, { status: 500 });
  }
}
