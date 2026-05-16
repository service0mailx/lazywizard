"use client";

import { motion } from "framer-motion";

interface UsageRingProps {
  percent: number;
  size?: number;
  stroke?: number;
  isUnlimited?: boolean;
  labelTop?: string;
  labelBottom?: string;
  isLow?: boolean;
}

export function UsageRing({
  percent,
  size = 96,
  stroke = 8,
  isUnlimited = false,
  labelTop,
  labelBottom,
  isLow = false,
}: UsageRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const dashOffset = isUnlimited ? 0 : circumference - (clamped / 100) * circumference;
  const progressClass = isUnlimited
    ? "text-primary"
    : isLow || clamped > 80
      ? "text-error"
      : clamped > 50
        ? "text-secondary"
        : "text-primary";

  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={isUnlimited ? "Unlimited usage" : `${Math.round(clamped)}% of daily uses consumed`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-surface-container-highest"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className={`${progressClass} drop-shadow-[0_0_10px_currentColor]`}
          style={{ opacity: 0.95 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {labelTop && (
          <span className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
            {labelTop}
          </span>
        )}
        <span className="font-[family-name:var(--font-space-grotesk)] text-xl md:text-2xl font-bold text-on-surface leading-none">
          {isUnlimited ? (
            <span className="material-symbols-outlined text-2xl align-middle">all_inclusive</span>
          ) : (
            `${Math.round(clamped)}%`
          )}
        </span>
        {labelBottom && (
          <span className="text-[10px] text-on-surface-variant mt-0.5">{labelBottom}</span>
        )}
      </div>
    </div>
  );
}
