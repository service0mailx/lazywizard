"use client";

import { motion } from "framer-motion";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: string;
  color?: "primary" | "secondary" | "success" | "error";
  trend?: { value: number; label: string };
  delay?: number;
}

export function StatsCard({ title, value, icon, color = "primary", trend, delay = 0 }: StatsCardProps) {
  const colorMap = {
    primary: "text-primary bg-primary/10 border-primary/20",
    secondary: "text-secondary bg-secondary/10 border-secondary/20",
    success: "text-success bg-success/10 border-success/20",
    error: "text-error bg-error/10 border-error/20",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="glass-panel rounded-2xl p-5 border border-white/[0.06]"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-on-surface-variant">{title}</span>
        <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${colorMap[color]}`}>
          <span className="material-symbols-outlined text-[20px]">{icon}</span>
        </div>
      </div>
      <p className="text-2xl font-bold text-on-surface mb-1">{value}</p>
      {trend && (
        <p className="text-xs text-on-surface-variant">
          <span className={trend.value >= 0 ? "text-success" : "text-error"}>
            {trend.value >= 0 ? "+" : ""}{trend.value}%
          </span>{" "}
          {trend.label}
        </p>
      )}
    </motion.div>
  );
}
