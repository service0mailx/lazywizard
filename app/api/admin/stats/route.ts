import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Total users
    const totalUsers = await prisma.user.count();

    // Active today (users with usage logs today)
    const today = new Date().toISOString().split("T")[0];
    const activeToday = await prisma.usageLog.groupBy({
      by: ["userId"],
      where: { date: today, userId: { not: null } },
      _count: true,
    });

    // Revenue this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const invoices = await prisma.invoice.findMany({
      where: { createdAt: { gte: startOfMonth }, status: "paid" },
    });
    const revenue = invoices.reduce((sum, inv) => sum + inv.amount, 0);

    // Plan distribution
    const planCounts = await prisma.user.groupBy({
      by: ["plan"],
      _count: { plan: true },
    });
    const plans: Record<string, number> = {};
    planCounts.forEach((p) => {
      plans[p.plan] = p._count.plan;
    });

    // Signups over last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const users = await prisma.user.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
    });

    const signupsByDay: Record<string, number> = {};
    for (let i = 0; i <= 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      signupsByDay[d.toISOString().split("T")[0]] = 0;
    }
    users.forEach((u) => {
      const day = u.createdAt.toISOString().split("T")[0];
      if (signupsByDay[day] !== undefined) {
        signupsByDay[day]++;
      }
    });

    const labels = Object.keys(signupsByDay).sort();
    const data = labels.map((d) => signupsByDay[d]);

    return NextResponse.json({
      totalUsers,
      activeToday: activeToday.length,
      revenue,
      plans,
      signups: { labels, data },
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
