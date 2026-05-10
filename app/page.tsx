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
    color: "primary",
    href: "/chat",
  },
  {
    id: "spotify",
    name: "Spotify Downloader",
    description: "Fetch any public Spotify playlist and download matching tracks from YouTube Music.",
    icon: "music_note",
    color: "secondary",
    href: "/spotify",
  },
  {
    id: "transcript",
    name: "Media Transcript",
    description: "Extract transcripts from YouTube, Facebook, or direct media links.",
    icon: "graphic_eq",
    color: "tertiary",
    href: "/transcript",
  },
  {
    id: "downloader",
    name: "Social Downloader",
    description: "Fetch Video, MP3, or PNG assets from major social platforms securely.",
    icon: "download",
    color: "accent",
    href: "/downloader",
  },
  {
    id: "image",
    name: "Image Generator",
    description: "Create stunning visuals from text prompts using cutting-edge diffusion models.",
    icon: "image",
    color: "primary",
    href: "/image",
  },
];

const colorMap: Record<string, { bg: string; border: string; text: string; hoverBg: string }> = {
  primary: {
    bg: "bg-primary/10",
    border: "border-primary/20",
    text: "text-primary",
    hoverBg: "group-hover:bg-primary/20",
  },
  secondary: {
    bg: "bg-secondary/10",
    border: "border-secondary/20",
    text: "text-secondary",
    hoverBg: "group-hover:bg-secondary/20",
  },
  tertiary: {
    bg: "bg-tertiary/10",
    border: "border-tertiary/20",
    text: "text-tertiary",
    hoverBg: "group-hover:bg-tertiary/20",
  },
  accent: {
    bg: "bg-accent/10",
    border: "border-accent/20",
    text: "text-accent",
    hoverBg: "group-hover:bg-accent/20",
  },
};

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
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 md:py-12">
        {/* Hero Search Section */}
        <section className="mb-10 md:mb-14 text-center relative z-10">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-5xl lg:text-6xl font-bold text-on-surface mb-4 md:mb-5 leading-tight"
          >
            What can I help you build?
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-base md:text-lg text-on-surface-variant mb-7 md:mb-9 max-w-2xl mx-auto px-2 leading-relaxed"
          >
            Access powerful AI tools, download media instantly, or analyze transcripts in seconds.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-3xl mx-auto relative group px-2"
          >
            <div className="absolute inset-0 bg-primary/15 rounded-full blur-2xl group-hover:bg-primary/25 transition-all duration-700 z-0"></div>
            <div className="relative z-10 flex items-center bg-surface-container-low/80 border border-white/[0.08] rounded-full px-4 md:px-6 py-2 focus-within:border-secondary/60 focus-within:shadow-[0_0_20px_rgba(86,220,245,0.15)] transition-all duration-300">
              <span className="material-symbols-outlined text-outline-variant mr-3 md:mr-4 text-[22px] md:text-[26px]">search</span>
              <input
                className="w-full bg-transparent border-none text-on-surface text-base md:text-lg focus:ring-0 placeholder:text-outline-variant py-2.5 md:py-3 outline-none"
                placeholder="Ask or paste anything here..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
              <button
                onClick={handleSearch}
                className="ml-2 bg-primary text-on-primary rounded-full p-2.5 flex items-center justify-center hover:opacity-90 transition-opacity shrink-0 btn-premium"
              >
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  arrow_forward
                </span>
              </button>
            </div>
          </motion.div>

          {/* AI Action Chips */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap justify-center gap-2 mt-5 md:mt-7 px-2"
          >
            {[
              { label: "Summarize Text", href: "/transcript" },
              { label: "Extract Audio", href: "/transcript" },
              { label: "Generate Image", href: "/image" },
            ].map((chip, index) => (
              <motion.button
                key={chip.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + index * 0.06 }}
                whileHover={{ scale: 1.05, y: -1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push(chip.href)}
                className="px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/25 text-secondary text-[13px] font-semibold cursor-pointer hover:bg-secondary/20 hover:border-secondary/40 transition-all duration-200"
              >
                {chip.label}
              </motion.button>
            ))}
          </motion.div>
        </section>

        {/* Tools Bento Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 md:gap-5 relative z-10">
          {tools.map((tool, index) => {
            const c = colorMap[tool.color];
            return (
              <motion.div
                key={tool.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * index + 0.3 }}
                whileHover={{ y: -2 }}
              >
                <Link href={tool.href}>
                  <div className="glass-panel rounded-2xl p-5 md:p-6 glow-hover transition-all duration-300 flex flex-col cursor-pointer group h-full">
                    <div className={"w-11 h-11 rounded-xl " + c.bg + " border " + c.border + " flex items-center justify-center mb-4 " + c.hoverBg + " transition-colors duration-300"}>
                      <span className={"material-symbols-outlined " + c.text + " text-[24px]"}>
                        {tool.icon}
                      </span>
                    </div>
                    <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg md:text-xl font-semibold text-on-surface mb-2">
                      {tool.name}
                    </h3>
                    <p className="text-sm text-on-surface-variant/90 mb-5 flex-grow leading-relaxed">
                      {tool.description}
                    </p>
                    <div className={"flex items-center " + c.text + " text-[13px] font-semibold group-hover:translate-x-1 transition-transform duration-300"}>
                      Launch <span className="material-symbols-outlined ml-1 text-lg">arrow_right_alt</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </section>

        {/* Recent Activity / Stats Area */}
        <section className="mt-8 md:mt-12 grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5">
          <div className="lg:col-span-2 glass-panel rounded-2xl p-5 md:p-6">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4 mb-4">
              <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg md:text-xl font-semibold text-on-surface">
                Recent Activity
              </h3>
              {activities.length > 0 && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={clearActivities}
                  className="text-secondary text-[13px] font-semibold hover:underline"
                >
                  Clear All
                </motion.button>
              )}
            </div>

            {activities.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col items-center justify-center py-12 text-center"
              >
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center mb-3 border border-white/[0.06]"
                >
                  <span className="material-symbols-outlined text-2xl text-outline-variant/60">history</span>
                </motion.div>
                <p className="text-on-surface-variant text-sm">No recent activity yet.</p>
                <p className="text-on-surface-variant/60 text-xs mt-1">Your actions will appear here.</p>
              </motion.div>
            ) : (
              <ul className="flex flex-col gap-1">
                {activities.slice(0, 6).map((item, index) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.3 }}
                    whileHover={{ x: 2 }}
                  >
                  <Link href={
                    item.type === "image" ? "/image" :
                    item.type === "transcript" ? "/transcript" :
                    item.type === "download" ? "/downloader" :
                    item.type === "spotify" ? "/spotify" :
                    item.type === "chat" || item.type === "search" || item.type === "upload" ? "/chat" : "/"
                  }>
                    <li className="flex items-center justify-between p-2.5 hover:bg-white/[0.03] rounded-xl transition-colors cursor-pointer gap-3">
                      <div className="flex items-center gap-3 md:gap-4 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0 border border-white/[0.05]">
                          <span className="material-symbols-outlined text-[18px] text-on-surface-variant/70">{activityIconMap[item.type] || "history"}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-on-surface truncate font-medium">{item.label}</p>
                          <p className="text-[12px] font-medium text-on-surface-variant/70">{formatTimeAgo(item.timestamp)}</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 bg-surface-container-high rounded-lg text-[11px] font-semibold text-on-surface-variant/80 shrink-0 border border-white/[0.04]">
                        {item.tag}
                      </span>
                    </li>
                  </Link>
                  </motion.div>
                ))}
              </ul>
            )}
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            className="glass-panel rounded-2xl p-5 md:p-6 flex flex-col justify-center items-center text-center relative overflow-hidden"
          >
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
              className="w-14 h-14 rounded-full bg-secondary/10 border border-secondary/25 flex items-center justify-center mb-4 relative"
            >
              <div className="absolute inset-0 bg-secondary rounded-full blur-lg opacity-15 animate-pulse"></div>
              <span className="material-symbols-outlined text-secondary text-[28px] relative z-10" style={{ fontVariationSettings: "'FILL' 1" }}>
                bolt
              </span>
            </motion.div>
            <motion.h2
              key={tasksToday}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-[family-name:var(--font-space-grotesk)] text-4xl md:text-5xl font-bold text-on-surface mb-1"
            >
              {tasksToday}
            </motion.h2>
            <p className="text-[12px] font-semibold text-on-surface-variant/80 uppercase tracking-[0.15em]">
              Tasks completed today
            </p>
            <motion.div
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="absolute -bottom-12 -right-12 w-40 h-40 bg-secondary/5 rounded-full blur-3xl pointer-events-none"
            />
          </motion.div>
        </section>
      </div>
    </Layout>
  );
}
