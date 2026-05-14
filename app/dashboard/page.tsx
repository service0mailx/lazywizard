"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Layout } from "../components/Layout";
import { useActivityStore, formatTimeAgo, activityIconMap } from "../hooks/useActivityStore";

interface UsageData {
  total: number;
  byTool: Record<string, number>;
  limit: number | null;
  remaining: number | null;
  tier: string;
}

const quickActions = [
  { label: "AI Chat", icon: "forum", href: "/chat", color: "primary" },
  { label: "Generate Image", icon: "image", href: "/image", color: "primary" },
  { label: "Transcribe", icon: "graphic_eq", href: "/transcript", color: "secondary" },
  { label: "Download", icon: "download", href: "/downloader", color: "secondary" },
];

export default function DashboardPage() {
  const { data: session } = useSession();
  const [usage, setUsage] = useState<UsageData | null>(null);
  const { activities, syncActivities } = useActivityStore();
  const recent = activities.slice(0, 5);

  useEffect(() => {
    syncActivities();
  }, [syncActivities]);

  useEffect(() => {
    fetch("/api/usage/today")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setUsage(data);
      })
      .catch(() => {});
  }, []);

  const isUnlimited = usage ? usage.tier === "admin" || usage.tier === "lifetime" || usage.limit === null || usage.limit === Infinity : false;
  const progress = usage ? (isUnlimited ? 100 : Math.min(100, (usage.total / (usage.limit || 1)) * 100)) : 0;
  const isLow = usage && !isUnlimited ? (usage.remaining || 0) <= 2 : false;

  return (
    <Layout title="Dashboard">
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-[1280px] mx-auto">
          {/* Welcome */}
          <motion.header
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 md:mb-8"
          >
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Welcome back{session?.user?.name ? ", " + session.user.name.split(" ")[0] : ""}
            </h1>
            <p className="text-base text-on-surface-variant">
              Here's what's happening with your account today.
            </p>
          </motion.header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
            {/* Main Column */}
            <div className="lg:col-span-8 flex flex-col gap-4 md:gap-6">
              {/* Usage Stats */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">data_usage</span>
                    <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                      Usage Today
                    </h2>
                  </div>
                  <Link href="/billing" className="text-sm text-secondary font-semibold hover:underline">
                    View Details
                  </Link>
                </div>

                {usage ? (
                  <div className="space-y-5">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="glass-panel rounded-xl p-4 border border-white/[0.04]">
                        <p className="text-xs text-on-surface-variant uppercase tracking-wider mb-1">Used</p>
                        <p className="text-2xl font-bold text-on-surface">{usage.total}</p>
                      </div>
                      <div className="glass-panel rounded-xl p-4 border border-white/[0.04]">
                        <p className="text-xs text-on-surface-variant uppercase tracking-wider mb-1">Limit</p>
                        <p className="text-2xl font-bold text-on-surface">
                          {isUnlimited ? (
                            <span className="material-symbols-outlined text-2xl">all_inclusive</span>
                          ) : (
                            usage.limit
                          )}
                        </p>
                      </div>
                      <div className="glass-panel rounded-xl p-4 border border-white/[0.04]">
                        <p className="text-xs text-on-surface-variant uppercase tracking-wider mb-1">Remaining</p>
                        <p className={`text-2xl font-bold ${isLow ? "text-error" : "text-secondary"}`}>
                          {isUnlimited ? (
                            <span className="material-symbols-outlined text-2xl">all_inclusive</span>
                          ) : (
                            usage.remaining
                          )}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm text-on-surface-variant">Daily Progress</span>
                        <span className="text-sm font-semibold text-on-surface">
                          {isUnlimited ? "∞" : `${Math.round(progress)}%`}
                        </span>
                      </div>
                      <div className="w-full h-3 bg-surface-container-highest rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`h-full rounded-full ${
                            isUnlimited
                              ? "bg-primary"
                              : progress > 80
                                ? "bg-error"
                                : progress > 50
                                  ? "bg-secondary"
                                  : "bg-primary"
                          }`}
                        />
                      </div>
                    </div>

                    {isLow && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 p-3 rounded-xl bg-error/10 border border-error/20"
                      >
                        <span className="material-symbols-outlined text-error">warning</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-error">Running low on daily uses</p>
                          <p className="text-xs text-error/70">Upgrade to Pro for 50 uses/day or Lifetime for unlimited.</p>
                        </div>
                        <Link href="/pricing" className="px-3 py-1.5 rounded-lg bg-error text-on-error text-xs font-semibold hover:opacity-90 transition-opacity shrink-0">
                          Upgrade
                        </Link>
                      </motion.div>
                    )}

                    {Object.keys(usage.byTool).length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {Object.entries(usage.byTool).map(([tool, count]) => (
                          <div key={tool} className="glass-panel rounded-xl p-3 border border-white/[0.04]">
                            <p className="text-xs text-on-surface-variant uppercase tracking-wider">{tool}</p>
                            <p className="text-lg font-bold text-on-surface">{count}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-8">
                    <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
                  </div>
                )}
              </motion.div>

              {/* Quick Actions */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-secondary">rocket_launch</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Quick Actions
                  </h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {quickActions.map((action, index) => (
                    <motion.div
                      key={action.label}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + index * 0.05 }}
                    >
                      <Link href={action.href}>
                        <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-surface-container/40 border border-white/[0.04] hover:bg-white/[0.03] hover:border-white/[0.08] transition-all cursor-pointer group">
                          <div className={`w-10 h-10 rounded-lg ${action.color === "primary" ? "bg-primary/10 border-primary/20" : "bg-secondary/10 border-secondary/20"} border flex items-center justify-center`}>
                            <span className={`material-symbols-outlined text-[20px] ${action.color === "primary" ? "text-primary" : "text-secondary"}`}>
                              {action.icon}
                            </span>
                          </div>
                          <span className="text-sm font-medium text-on-surface group-hover:text-primary transition-colors">{action.label}</span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Recent Activity */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">history</span>
                    <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                      Recent Activity
                    </h2>
                  </div>
                  <Link href="/history" className="text-sm text-secondary font-semibold hover:underline">
                    View All
                  </Link>
                </div>

                {recent.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <span className="material-symbols-outlined text-3xl text-outline-variant/60 mb-2">history</span>
                    <p className="text-sm text-on-surface-variant">No recent activity.</p>
                    <p className="text-xs text-on-surface-variant/60 mt-1">Use a tool to get started.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {recent.map((item, index) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <Link href={
                          item.type === "image" ? "/image" :
                          item.type === "transcript" ? "/transcript" :
                          item.type === "download" ? "/downloader" :
                          item.type === "spotify" ? "/spotify" :
                          "/chat"
                        }>
                          <div className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.03] transition-colors cursor-pointer">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0 border border-white/[0.05]">
                                <span className="material-symbols-outlined text-[18px] text-on-surface-variant/70">{activityIconMap[item.type] || "history"}</span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm text-on-surface truncate font-medium">{item.label}</p>
                                <p className="text-[12px] font-medium text-on-surface-variant/70">{formatTimeAgo(item.timestamp)}</p>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 bg-surface-container-high rounded-lg text-[11px] font-semibold text-on-surface-variant/80 border border-white/[0.04] shrink-0">
                              {item.tag}
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-4 flex flex-col gap-4 md:gap-6">
              {/* Plan Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-primary">workspace_premium</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Your Plan
                  </h2>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-2xl">star</span>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-on-surface capitalize">{session?.user?.plan || "free"}</p>
                    <p className="text-sm text-on-surface-variant">{usage ? (isUnlimited ? "Unlimited uses" : `${usage.limit} uses per day`) : "Loading..."}</p>
                  </div>
                </div>

                <Link href="/billing" className="block w-full text-center py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-semibold hover:bg-primary/20 transition-all"
                >
                  Manage Subscription
                </Link>
              </motion.div>

              {/* Tips */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-secondary">lightbulb</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Tips
                  </h2>
                </div>
                <div className="space-y-3">
                  {[
                    { icon: "chat", text: "Use specific prompts for better AI responses." },
                    { icon: "image", text: "Image generation works best with detailed descriptions." },
                    { icon: "download", text: "Social Downloader supports YouTube, Instagram, TikTok." },
                  ].map((tip, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-surface-container/40 border border-white/[0.04]">
                      <span className="material-symbols-outlined text-secondary text-[18px] mt-0.5">{tip.icon}</span>
                      <p className="text-sm text-on-surface-variant">{tip.text}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
