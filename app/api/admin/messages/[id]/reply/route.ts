import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { reply } = await request.json() as { reply: string };
  if (!reply?.trim()) return NextResponse.json({ error: "Reply text required" }, { status: 400 });

  const msg = await prisma.contactMessage.findUnique({ where: { id: params.id } });
  if (!msg) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let emailSent = false;

  // Attempt SMTP send
  try {
    const smtpRows = await prisma.siteConfig.findMany({
      where: { key: { in: ["smtp_host", "smtp_port", "smtp_user", "smtp_pass", "smtp_from"] } },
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
        to: msg.email,
        subject: `Re: ${msg.subject || "Your message to LazyWizard"}`,
        text: `Hi ${msg.name || "there"},\n\n${reply}\n\n---\nLazyWizard Support`,
        replyTo: smtp.smtp_from || smtp.smtp_user,
      });
      emailSent = true;
    }
  } catch {
    // SMTP optional
  }

  const updated = await prisma.contactMessage.update({
    where: { id: params.id },
    data: { reply: reply.trim(), status: "replied", repliedAt: new Date() },
  });

  return NextResponse.json({ ...updated, emailSent });
}
