"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface SignupData {
  labels: string[];
  data: number[];
}

interface DashboardStats {
  totalUsers: number;
  activeToday: number;
  revenue: number;
  signups: SignupData;
  plans: Record<string, number>;
}

const PLAN_COLORS: Record<string, string> = {
  free: "#9ca3af",
  pro: "#d0bcff",
  lifetime: "#67e8f9",
  admin: "#86efac",
  guest: "#fca5a5",
};

function formatDateLabel(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function UserChart() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setStats(data);
      })
      .catch(() => {});
  }, []);

  const signupChartData =
    stats?.signups.labels.map((label, i) => ({
      date: formatDateLabel(label),
      fullDate: label,
      count: stats.signups.data[i],
    })) || [];

  const planChartData = stats
    ? Object.entries(stats.plans).map(([plan, count]) => ({
        name: plan.charAt(0).toUpperCase() + plan.slice(1),
        value: count,
        color: PLAN_COLORS[plan] || "#d0bcff",
      }))
    : [];

  const totalUsers = planChartData.reduce((a, b) => a + b.value, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      {/* Signups Area Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-panel rounded-2xl p-5 md:p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <span className="material-symbols-outlined text-primary">trending_up</span>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
            User Signups (30 Days)
          </h2>
        </div>
        {stats ? (
          <div className="h-56 md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={signupChartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="signupGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d0bcff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#d0bcff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(15,15,25,0.95)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "12px",
                    color: "#e0e0e0",
                    fontSize: "12px",
                  }}
                  formatter={((value: any) => [`${value} users`, "Signups"]) as any}
                  labelFormatter={((label: any) => `Date: ${label}`) as any}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#d0bcff"
                  strokeWidth={2}
                  fill="url(#signupGradient)"
                  dot={{ r: 3, fill: "#d0bcff", strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: "#d0bcff", stroke: "#fff", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center h-56 md:h-64">
            <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
          </div>
        )}
      </motion.div>

      {/* Plan Distribution Donut */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="glass-panel rounded-2xl p-5 md:p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <span className="material-symbols-outlined text-secondary">pie_chart</span>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
            Plan Distribution
          </h2>
        </div>
        {stats ? (
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="h-48 w-full sm:w-1/2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {planChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "rgba(15,15,25,0.95)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: "12px",
                      color: "#e0e0e0",
                      fontSize: "12px",
                    }}
                    formatter={((value: any, name: any) => [
                      `${value} (${((value / totalUsers) * 100).toFixed(1)}%)`,
                      name,
                    ]) as any}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full sm:w-1/2 space-y-2">
              {planChartData.map((entry) => (
                <div key={entry.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="text-sm text-on-surface">{entry.name}</span>
                  </div>
                  <span className="text-sm text-on-surface-variant">
                    {entry.value} ({((entry.value / totalUsers) * 100).toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-48">
            <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
          </div>
        )}
      </motion.div>
    </div>
  );
}
