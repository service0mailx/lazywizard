import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const configs = await prisma.siteConfig.findMany();
  return NextResponse.json(Object.fromEntries(configs.map((c) => [c.key, c.value])));
}
