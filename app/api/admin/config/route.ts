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
  const { siteName, logoStyle, planPrices } = await request.json();
  if (siteName !== undefined) {
    await prisma.siteConfig.upsert({
      where: { key: "siteName" },
      update: { value: siteName },
      create: { key: "siteName", value: siteName },
    });
  }
  if (logoStyle !== undefined) {
    await prisma.siteConfig.upsert({
      where: { key: "logoStyle" },
      update: { value: logoStyle },
      create: { key: "logoStyle", value: logoStyle },
    });
  }
  if (planPrices !== undefined) {
    await prisma.siteConfig.upsert({
      where: { key: "planPrices" },
      update: { value: planPrices },
      create: { key: "planPrices", value: planPrices },
    });
  }
  return NextResponse.json({ success: true });
}
