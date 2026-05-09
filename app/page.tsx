"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Layout } from "./components/Layout";
import { useActivityStore, formatTimeAgo, activityIconMap } from "./hooks/useActivityStore";

const tools = [
  {
    id: "chat",
    name: "AI Chat",
    description: "Advanced conversational models for coding, writing, and brainstorming.",
    icon: "forum",
    gradient: "from-violet-500/20 to-fuchsia-500/20",
    iconBg: "bg-violet-500/15 text-violet-400",
    borderColor: "border-violet-500/20 hover:border-violet-500/40",
    href: "/chat",
  },
  {
    id: "transcript",
    name: "Media Transcript",
    description: "Extract transcripts from YouTube, Facebook, or direct media links.",
    icon: "graphic_eq",
    gradient: "from-cyan-500/20 to-blue-500/20",
    iconBg: "bg-cyan-500/15 text-cyan-400",
    borderColor: "border-cyan-500/20 hover:border-cyan-500/40",
    href: "/transcript",
  },
  {
    id: "downloader",
    name: "Social Downloader",
    description: "Fetch Video, MP3, or PNG assets from major social platforms securely.",
    icon: "download",
    gradient: "from-pink-500/20 to-rose-500/20",
    iconBg: "bg-pink-500/15 text-pink-400",
    borderColor: "border-pink-500/20 hover:border-pink-500/40",
    href: "/downloader",
  },
  {
    id: "image",
    name: "Image Generator",
    description: "Create stunning visuals from text prompts using cutting-edge diffusion models.",
    icon: "image",
    gradient: "from-amber-500/20 to-orange-500/20",
    iconBg: "bg-amber-500/15 text-amber-400",
    borderColor: "border-amber-500/20 hover:border-amber-500/40",
    href: "/image",
  },
];

const quickActions = [
  { label: "Summarize Text", href: "/transcript", icon: "summarize" },
  { label: "Extract Audio", href: "/transcript", icon: "headphones" },
  { label: "Generate Image", href: "/image", icon: "auto_awesome" },
];

function isToday(timestamp: number): boolean {
  const d = new Date(timestamp);
  const now = new Date();
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
}

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const { activities, clearActivities } = useActivityStore();
  const tasksToday = activities.filter((a) => isToday(a.timestamp)).length;

  const handleSearch = () => {
    if (searchQuery.trim()) {
      router.push(`/chat?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <Layout>
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 md:py-14">
        {/* Hero Search Section */}
        <section className="mb-12 md:mb-16 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-2"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              AI Utility Hub
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="font-[family-name:var(--font-space-grotesk)] text-4xl md:text-6xl font-bold text-on-surface mb-4 md:mb-5 tracking-tight"
          >
            What can I help
            <br className="md:hidden" /> you build?
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-base md:text-lg text-on-surface-variant mb-8 md:mb-10 max-w-xl mx-auto leading-relaxed"
          >
            Access powerful AI tools, download media instantly, or analyze transcripts in seconds.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="max-w-2xl mx-auto relative group px-2"
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 via-secondary/20 to-primary/30 rounded-2xl blur-xl opacity-40 group-hover:opacity-60 transition-opacity duration-500" />
            <div className="relative glass-panel rounded-2xl px-4 md:px-6 py-3 flex items-center gap-3 glow-border transition-all duration-300">
              <span className="material-symbols-outlined text-outline text-2xl">search</span>
              <input
                className="w-full bg-transparent border-none text-on-surface text-base md:text-lg focus:ring-0 placeholder:text-outline-variant py-2 outline-none"
                placeholder="Ask or paste anything here..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
              <button
                onClick={handleSearch}
                className="shrink-0 h-10 w-10 rounded-xl btn btn-primary flex items-center justify-center"
                aria-label="Search"
              >
                <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                  arrow_forward
                </span>
              </button>
            </div>
          </motion.div>

          {/* AI Action Chips */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex flex-wrap justify-center gap-2.5 mt-6 px-2"
          >
            {quickActions.map((chip) => (
              <button
                key={chip.label}
                onClick={() => router.push(chip.href)}
                className="group inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-sm font-medium hover:bg-secondary/20 hover:border-secondary/40 transition-all duration-200"
              >
                <span className="material-symbols-outlined text-[18px]">{chip.icon}</span>
                {chip.label}
              </button>
            ))}
          </motion.div>
        </section>

        {/* Tools Bento Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 relative z-10">
          {tools.map((tool, index) => (
            <motion.div
              key={tool.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 * index + 0.4 }}
            >
              <Link href={tool.href} className="block h-full">
                <div className={`glass-panel rounded-2xl p-6 card-lift glow-hover h-full flex flex-col group border ${tool.borderColor} transition-colors duration-300`}>
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br ${tool.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                  <div className={`relative w-12 h-12 rounded-xl ${tool.iconBg} border border-white/10 flex items-center justify-center mb-5`}>
                    <span className="material-symbols-outlined text-[26px]">
                      {tool.icon}
                    </span>
                  </div>
                  <h3 className="relative font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface mb-2 tracking-tight">
                    {tool.name}
                  </h3>
                  <p className="relative text-sm text-on-surface-variant mb-5 flex-grow leading-relaxed">
                    {tool.description}
                  </p>
                  <div className="relative flex items-center text-sm font-semibold text-primary group-hover:text-secondary transition-colors duration-300">
                    Launch
                    <span className="material-symbols-outlined ml-1 text-lg group-hover:translate-x-1 transition-transform duration-300">
                      arrow_right_alt
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </section>

        {/* Recent Activity / Stats Area */}
        <section className="mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5">
          <div className="lg:col-span-2 glass-panel rounded-2xl p-5 md:p-6">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4 mb-4">
              <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface tracking-tight">
                Recent Activity
              </h3>
              {activities.length > 0 && (
                <button
                  onClick={clearActivities}
                  className="text-sm font-medium text-on-surface-variant hover:text-destructive transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>

            {activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-2xl text-outline-variant">history</span>
                </div>
                <p className="text-on-surface-variant text-sm font-medium">No recent activity yet.</p>
                <p className="text-on-surface-variant/60 text-xs mt-1">Your actions will appear here.</p>
              </div>
            ) : (
              <ul className="flex flex-col gap-1">
                {activities.slice(0, 6).map((item) => (
                  <Link
                    key={item.id}
                    href={
                      item.type === "image"
                        ? "/image"
                        : item.type === "transcript"
                        ? "/transcript"
                        : item.type === "download"
                        ? "/downloader"
                        : item.type === "chat" || item.type === "search" || item.type === "upload"
                        ? "/chat"
                        : "/"
                    }
                  >
                    <li className="flex items-center justify-between p-3 hover:bg-white/[0.03] rounded-xl transition-colors cursor-pointer gap-3 group">
                      <div className="flex items-center gap-3 md:gap-4 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0 group-hover:bg-primary/10 transition-colors">
                          <span className="material-symbols-outlined text-on-surface-variant text-lg">
                            {activityIconMap[item.type] || "history"}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-on-surface font-medium truncate">{item.label}</p>
                          <p className="text-xs text-on-surface-variant">{formatTimeAgo(item.timestamp)}</p>
                        </div>
                      </div>
                      <span className="badge bg-surface-container-high text-on-surface-variant border border-white/[0.06]">
                        {item.tag}
                      </span>
                    </li>
                  </Link>
                ))}
              </ul>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6 flex flex-col justify-center items-center text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-primary/5 pointer-events-none" />
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-secondary/20 to-primary/20 border border-secondary/20 flex items-center justify-center mb-5">
              <div className="absolute inset-0 rounded-2xl bg-secondary/20 blur-lg animate-pulse-glow" />
              <span className="material-symbols-outlined text-secondary text-[32px] relative z-10" style={{ fontVariationSettings: "'FILL' 1" }}>
                bolt
              </span>
            </div>
            <h2 className="relative font-[family-name:var(--font-space-grotesk)] text-5xl font-bold text-on-surface mb-2">
              {tasksToday}
            </h2>
            <p className="relative text-xs font-semibold text-on-surface-variant uppercase tracking-[0.15em]">
              Tasks today
            </p>
          </div>
        </section>
      </div>
    </Layout>
  );
}
