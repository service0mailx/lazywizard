"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { activityIconMap, formatTimeAgo } from "../hooks/useActivityStore";
import { ACTIVITY_ROUTE_MAP } from "@/lib/routes";

type ActivityType = "chat" | "image" | "image-tools" | "transcript" | "upload" | "search" | "download" | "spotify" | "prompt-builder";

interface ActivityItem {
  id: string;
  type: ActivityType;
  label: string;
  tag?: string;
  timestamp: number | string | Date;
}

interface ActivityRowProps {
  item: ActivityItem;
  delay?: number;
  variant?: "default" | "compact";
}

const FALLBACK_ROUTE = "/";

export function ActivityRow({ item, delay = 0, variant = "default" }: ActivityRowProps) {
  const href = ACTIVITY_ROUTE_MAP?.[item.type] ?? FALLBACK_ROUTE;
  const ts =
    typeof item.timestamp === "number"
      ? item.timestamp
      : item.timestamp instanceof Date
        ? item.timestamp.getTime()
        : Date.parse(item.timestamp);

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ delay }}
    >
      <Link
        href={href}
        className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40"
      >
        <div
          className={`flex items-center justify-between rounded-xl border border-outline-variant/20 bg-surface-container/40 hover:bg-surface-container-high hover:border-primary/30 transition-all cursor-pointer group ${
            variant === "compact" ? "p-3" : "p-3 md:p-4"
          }`}
        >
          <div className="flex items-center gap-3 md:gap-4 min-w-0">
            <div
              className={`rounded-lg bg-surface-container-high flex items-center justify-center shrink-0 border border-outline-variant/30 group-hover:border-primary/40 transition-colors ${
                variant === "compact" ? "w-9 h-9" : "w-10 h-10 md:w-11 md:h-11"
              }`}
            >
              <span
                className={`material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors ${
                  variant === "compact" ? "text-[18px]" : "text-[20px]"
                }`}
              >
                {activityIconMap[item.type] || "history"}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm text-on-surface truncate font-medium">{item.label}</p>
              <p className="text-[12px] font-medium text-on-surface-variant">{formatTimeAgo(ts)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-3 shrink-0">
            {item.tag && (
              <span className="px-2 md:px-2.5 py-0.5 md:py-1 bg-surface-container-high rounded-lg text-[11px] font-semibold text-on-surface-variant border border-outline-variant/20 uppercase tracking-wider">
                {item.tag}
              </span>
            )}
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
              chevron_right
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
