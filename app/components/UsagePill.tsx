"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

interface UsageData {
  remaining: number | null;
  limit: number | null;
  tier: string;
}

export function UsagePill({ className = "" }: { className?: string }) {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const [usage, setUsage] = useState<UsageData | null>(null);

  useEffect(() => {
    let cancelled = false;
    const sessionId =
      typeof window !== "undefined"
        ? localStorage.getItem("guest-session-id") || ""
        : "";
    fetch("/api/usage/today", {
      headers: sessionId ? { "x-guest-session-id": sessionId } : {},
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || data.error) return;
        setUsage(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!usage) return null;

  const isUnlimited =
    usage.tier === "admin" ||
    usage.tier === "lifetime" ||
    usage.limit === null ||
    usage.limit === Infinity;

  if (isUnlimited) {
    return (
      <div
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-outline-variant/30 bg-surface-container/60 backdrop-blur-md text-xs sm:text-sm ${className}`}
      >
        <span className="material-symbols-outlined text-secondary text-[16px]">bolt</span>
        <span className="text-on-surface-variant">
          <span className="hidden sm:inline">Unlimited uses</span>
          <span className="sm:hidden">∞</span>
        </span>
      </div>
    );
  }

  const remaining = usage.remaining ?? 0;
  const limit = usage.limit ?? 0;
  const isLow = remaining <= 2;

  return (
    <Link
      href={isAuthenticated ? "/billing" : "/pricing"}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-outline-variant/30 bg-surface-container/60 backdrop-blur-md text-xs sm:text-sm hover:border-primary/40 hover:bg-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40 ${className}`}
      title={isLow ? "Running low — upgrade for more" : isAuthenticated ? "Manage plan" : "View pricing"}
    >
      <span className={`material-symbols-outlined text-[16px] ${isLow ? "text-warning animate-pulse" : "text-secondary"}`}>
        bolt
      </span>
      <span className="text-on-surface-variant">
        <span className="hidden sm:inline">Free uses left today: </span>
        <strong className={`font-semibold ${isLow ? "text-warning" : "text-primary"}`}>
          {remaining}/{limit}
        </strong>
      </span>
    </Link>
  );
}
