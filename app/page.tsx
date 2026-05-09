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
    color: "tertiary-container",
    href: "/spotify",
  },
  {
    id: "transcript",
    name: "Media Transcript",
    description: "Extract transcripts from YouTube, Facebook, or direct media links.",
    icon: "graphic_eq",
    color: "secondary",
    href: "/transcript",
  },
  {
    id: "downloader",
    name: "Social Downloader",
    description: "Fetch Video, MP3, or PNG assets from major social platforms securely.",
    icon: "download",
    color: "tertiary-container",
    href: "/downloader",
  },
  {
    id: "image",
    name: "Image Generator",
    description: "Create stunning visuals from text prompts using cutting-edge diffusion models.",
    icon: "image",
    color: "primary-fixed-dim",
    href: "/image",
  },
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
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 md:py-12">
        {/* Hero Search Section */}
        <section className="mb-10 md:mb-12 text-center relative z-10">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-5xl font-bold text-on-surface mb-3 md:mb-4"
          >
            What can I help you build?
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-base md:text-lg text-on-surface-variant mb-6 md:mb-8 max-w-2xl mx-auto px-2"
          >
            Access powerful AI tools, download media instantly, or analyze transcripts in seconds.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-3xl mx-auto relative group px-2"
          >
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl group-hover:bg-primary/30 transition-all duration-500 z-0"></div>
            <div className="relative z-10 flex items-center bg-surface-container-low border border-white/10 rounded-full px-4 md:px-6 py-2 focus-within:border-secondary focus-within:shadow-[0_0_15px_rgba(93,230,255,0.2)] transition-all duration-300">
              <span className="material-symbols-outlined text-outline mr-3 md:mr-4 text-[24px] md:text-[28px]">search</span>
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
                className="ml-2 bg-primary text-on-primary rounded-full p-2 flex items-center justify-center hover:opacity-90 transition-opacity shrink-0"
              >
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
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
            className="flex flex-wrap justify-center gap-2 mt-5 md:mt-6 px-2"
          >
            {[
              { label: "Summarize Text", href: "/transcript" },
              { label: "Extract Audio", href: "/transcript" },
              { label: "Generate Image", href: "/image" },
            ].map((chip) => (
              <button
                key={chip.label}
                onClick={() => router.push(chip.href)}
                className="px-3 md:px-4 py-1 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-[13px] font-semibold cursor-pointer hover:bg-secondary/25 transition-colors"
              >
                {chip.label}
              </button>
            ))}
          </motion.div>
        </section>

        {/* Tools Bento Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 md:gap-6 relative z-10">
          {tools.map((tool, index) => (
            <motion.div
              key={tool.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index + 0.3 }}
            >
              <Link href={tool.href}>
                <div className="glass-panel rounded-xl p-5 md:p-6 glow-hover transition-all duration-300 flex flex-col cursor-pointer group h-full">
                  <div className={`w-12 h-12 rounded-lg bg-${tool.color}/10 border border-${tool.color}/20 flex items-center justify-center mb-4 group-hover:bg-${tool.color}/20 transition-colors`}>
                    <span className={`material-symbols-outlined text-${tool.color} text-[28px]`}>
                      {tool.icon}
                    </span>
                  </div>
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl md:text-2xl font-semibold text-on-surface mb-2">
                    {tool.name}
                  </h3>
                  <p className="text-sm md:text-base text-on-surface-variant mb-4 flex-grow">
                    {tool.description}
                  </p>
                  <div className={`flex items-center text-${tool.color} text-[13px] font-semibold group-hover:translate-x-1 transition-transform`}>
                    Launch <span className="material-symbols-outlined ml-1 text-lg">arrow_right_alt</span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </section>

        {/* Recent Activity / Stats Area */}
        <section className="mt-8 md:mt-12 grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          <div className="lg:col-span-2 glass-panel rounded-xl p-5 md:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl md:text-2xl font-semibold text-on-surface">
                Recent Activity
              </h3>
              {activities.length > 0 && (
                <button
                  onClick={clearActivities}
                  className="text-secondary text-[13px] font-semibold hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <span className="material-symbols-outlined text-4xl text-outline-variant/50 mb-3">history</span>
                <p className="text-on-surface-variant text-sm">No recent activity yet.</p>
                <p className="text-on-surface-variant/60 text-xs mt-1">Your actions will appear here.</p>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {activities.slice(0, 6).map((item) => (
                  <Link key={item.id} href={
                    item.type === "image" ? "/image" :
                    item.type === "transcript" ? "/transcript" :
                    item.type === "download" ? "/downloader" :
                    item.type === "spotify" ? "/spotify" :
                    item.type === "chat" || item.type === "search" || item.type === "upload" ? "/chat" : "/"
                  }>
                    <li className="flex items-center justify-between p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer gap-3">
                      <div className="flex items-center gap-3 md:gap-4 min-w-0">
                        <span className="material-symbols-outlined text-outline-variant shrink-0">{activityIconMap[item.type] || "history"}</span>
                        <div className="min-w-0">
                          <p className="text-sm md:text-base text-on-surface truncate">{item.label}</p>
                          <p className="text-[13px] font-semibold text-on-surface-variant">{formatTimeAgo(item.timestamp)}</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 bg-surface-container-highest rounded text-xs text-on-surface-variant shrink-0">
                        {item.tag}
                      </span>
                    </li>
                  </Link>
                ))}
              </ul>
            )}
          </div>
          <div className="glass-panel rounded-xl p-5 md:p-6 flex flex-col justify-center items-center text-center">
            <div className="w-16 h-16 rounded-full bg-secondary/10 border border-secondary/30 flex items-center justify-center mb-4 relative">
              <div className="absolute inset-0 bg-secondary rounded-full blur-md opacity-20 animate-pulse"></div>
              <span className="material-symbols-outlined text-secondary text-[32px] relative z-10" style={{ fontVariationSettings: "'FILL' 1" }}>
                bolt
              </span>
            </div>
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-4xl md:text-5xl font-bold text-on-surface mb-1">
              {tasksToday}
            </h2>
            <p className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-widest">
              Tasks completed today
            </p>
          </div>
        </section>
      </div>
    </Layout>
  );
}
