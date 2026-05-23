"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Layout } from "../components/Layout";
import { useActivityStore, formatTimeAgo, activityIconMap } from "../hooks/useActivityStore";
import { useActivitySync } from "../hooks/useActivitySync";

type ActivityType = "chat" | "image" | "image-tools" | "transcript" | "upload" | "search" | "download" | "spotify" | "prompt-builder";

const filters: { label: string; value: ActivityType | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Chat", value: "chat" },
  { label: "Image", value: "image" },
  { label: "Image Tools", value: "image-tools" },
  { label: "Transcript", value: "transcript" },
  { label: "Download", value: "download" },
  { label: "Spotify", value: "spotify" },
  { label: "Prompts", value: "prompt-builder" },
  { label: "Search", value: "search" },
  { label: "Upload", value: "upload" },
];

const routeMap: Record<ActivityType, string> = {
  chat: "/chat",
  image: "/image",
  "image-tools": "/image-tools",
  "prompt-builder": "/prompt-builder",
  transcript: "/transcript",
  download: "/downloader",
  spotify: "/spotify",
  search: "/chat",
  upload: "/chat",
};

export default function HistoryPage() {
  const { activities, loading: activityLoading, clearActivities } = useActivityStore();
  useActivitySync();
  const [filter, setFilter] = useState<ActivityType | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = activities
    .filter((a) => (filter === "all" || a.type === filter))
    .filter((a) => a.label.toLowerCase().includes(searchQuery.toLowerCase()));

  const grouped = filtered.reduce<Record<string, typeof filtered>>((acc, item) => {
    const date = new Date(item.timestamp).toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(item);
    return acc;
  }, {});

  return (
    <Layout title="History">
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-[1280px] mx-auto">
          <header className="mb-6 md:mb-8">
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-3"
            >
              Activity History
            </motion.h1>
            <p className="text-base md:text-lg text-on-surface-variant leading-relaxed">
              Track every AI interaction, download, and tool usage.
            </p>
          </header>

          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant">search</span>
              <input
                type="text"
                placeholder="Search activity..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-surface-container-low border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-on-surface placeholder:text-outline-variant focus:border-secondary focus:shadow-[0_0_15px_rgba(93,230,255,0.2)] transition-all outline-none"
              />
            </div>
            {activities.length > 0 && (
              <button
                onClick={clearActivities}
                className="px-4 py-2.5 rounded-xl border border-error/30 text-error text-sm font-semibold hover:bg-error/10 transition-all shrink-0"
              >
                Clear All
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            {filters.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  filter === f.value
                    ? "bg-primary/15 text-primary border border-primary/20"
                    : "bg-surface-container/60 text-on-surface-variant border border-white/[0.06] hover:bg-surface-container-high"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {activityLoading ? (
            <div className="flex items-center justify-center py-20">
              <span className="material-symbols-outlined animate-spin text-3xl text-on-surface-variant/40">progress_activity</span>
            </div>
          ) : Object.keys(grouped).length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="w-16 h-16 rounded-2xl bg-surface-container-high flex items-center justify-center mb-4 border border-white/[0.06]"
              >
                <span className="material-symbols-outlined text-3xl text-outline-variant/60">history</span>
              </motion.div>
              <p className="text-on-surface-variant text-lg font-medium">No activity found</p>
              <p className="text-on-surface-variant/60 text-sm mt-1">Try adjusting filters or use a tool to generate activity.</p>
            </motion.div>
          ) : (
            <div className="space-y-8">
              {Object.entries(grouped).map(([date, items], groupIndex) => (
                <motion.div
                  key={date}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: groupIndex * 0.05 }}
                >
                  <h3 className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider mb-3 sticky top-0 bg-background/80 backdrop-blur-sm py-2 z-10">
                    {date}
                  </h3>
                  <div className="flex flex-col gap-2">
                    <AnimatePresence>
                      {items.map((item, index) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 12 }}
                          transition={{ delay: index * 0.03 }}
                        >
                          <Link href={routeMap[item.type] || "/"}>
                            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container/40 border border-white/[0.04] hover:bg-white/[0.03] hover:border-white/[0.08] transition-all cursor-pointer group">
                              <div className="flex items-center gap-3 md:gap-4 min-w-0">
                                <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0 border border-white/[0.05]">
                                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant/70">
                                    {activityIconMap[item.type] || "history"}
                                  </span>
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm text-on-surface truncate font-medium">{item.label}</p>
                                  <p className="text-[12px] font-medium text-on-surface-variant/70">{formatTimeAgo(item.timestamp)}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="px-2.5 py-1 bg-surface-container-high rounded-lg text-[11px] font-semibold text-on-surface-variant/80 border border-white/[0.04] uppercase tracking-wider">
                                  {item.tag}
                                </span>
                                <span className="material-symbols-outlined text-on-surface-variant/40 text-lg group-hover:text-primary group-hover:translate-x-1 transition-all">arrow_right_alt</span>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
    </Layout>
  );
}
