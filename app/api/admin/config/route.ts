import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const configs = await prisma.siteConfig.findMany();
  return NextResponse.json(Object.fromEntries(configs.map((c) => [c.key, c.value])));
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await request.json();
  const ALLOWED_KEYS = [
    "siteName", "logoStyle", "planPrices",
    "emailProvider", "smtpHost", "smtpPort", "smtpUser", "smtpPass", "emailFrom", "resendApiKey",
  ];
  for (const key of ALLOWED_KEYS) {
    if (body[key] !== undefined) {
      await prisma.siteConfig.upsert({
        where: { key },
        update: { value: body[key] },
        create: { key, value: body[key] },
      });
    }
  }
  return NextResponse.json({ success: true });
}
