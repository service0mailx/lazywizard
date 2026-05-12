"use client";

import { motion } from "framer-motion";

interface UsageRingProps {
  used: number;
  limit: number;
  size?: number;
  strokeWidth?: number;
}

export function UsageRing({ used, limit, size = 120, strokeWidth = 8 }: UsageRingProps) {
  const percentage = Math.min(100, (used / limit) * 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  const color = percentage > 80 ? "#ffb4ab" : percentage > 50 ? "#50d7f0" : "#d0bcff";

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{ strokeDasharray: circumference }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-on-surface">{used}</span>
        <span className="text-xs text-on-surface-variant">/ {limit}</span>
      </div>
    </div>
  );
}
