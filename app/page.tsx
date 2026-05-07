"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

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
    id: "transcript",
    name: "YT Transcript",
    description: "Instantly extract and summarize transcripts from any YouTube video URL.",
    icon: "description",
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

const recentActivity = [
  { icon: "description", label: "Summarized: AI Keynote 2024", time: "2 mins ago", tag: "YT Transcript" },
  { icon: "download", label: "Downloaded: tech_broll_01.mp4", time: "15 mins ago", tag: "Video" },
];

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearch = () => {
    if (searchQuery.trim()) {
      router.push(`/chat?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <nav className="hidden md:flex flex-col w-64 h-screen fixed left-0 top-0 pt-12 pb-6 px-4 glass-panel z-40">
        <div className="mb-12 flex items-center gap-2">
          <span className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-primary tracking-tight">
            AI Utility
          </span>
        </div>
        <div className="mb-8 px-2">
          <p className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider mb-1">
            Mode
          </p>
          <p className="text-base text-secondary">Power User Mode</p>
        </div>
        <Link
          href="/chat"
          className="mb-8 w-full py-4 px-4 rounded-lg bg-primary text-on-primary text-[13px] font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
            add
          </span>
          New Prompt
        </Link>
        <ul className="flex flex-col gap-2 flex-grow">
          <li>
            <Link
              href="/"
              className="flex items-center gap-4 px-4 py-2 bg-primary-container/20 text-primary font-bold rounded-xl border-l-4 border-primary transition-all duration-300"
            >
              <span className="material-symbols-outlined">dashboard</span>
              <span className="text-base">Dashboard</span>
            </Link>
          </li>
          <li>
            <Link
              href="/downloader"
              className="flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary rounded-xl border-l-4 border-transparent transition-all duration-300"
            >
              <span className="material-symbols-outlined">download</span>
              <span className="text-base">Social Downloader</span>
            </Link>
          </li>
          <li>
            <Link
              href="/transcript"
              className="flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary rounded-xl border-l-4 border-transparent transition-all duration-300"
            >
              <span className="material-symbols-outlined">description</span>
              <span className="text-base">YT Transcript</span>
            </Link>
          </li>
          <li>
            <Link
              href="/chat"
              className="flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary rounded-xl border-l-4 border-transparent transition-all duration-300"
            >
              <span className="material-symbols-outlined">forum</span>
              <span className="text-base">AI Chat</span>
            </Link>
          </li>
        </ul>
        <div className="mt-auto border-t border-white/10 pt-4">
          <ul className="flex flex-col gap-1">
            <li>
              <a className="flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary rounded-xl transition-all duration-300" href="#">
                <span className="material-symbols-outlined">help</span>
                <span className="text-base">Docs</span>
              </a>
            </li>
            <li>
              <a className="flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary rounded-xl transition-all duration-300" href="#">
                <span className="material-symbols-outlined">contact_support</span>
                <span className="text-base">Support</span>
              </a>
            </li>
          </ul>
        </div>
      </nav>

      {/* Top header */}
      <header className="fixed top-0 left-0 w-full z-50 flex items-center justify-between px-6 py-4 bg-surface/80 backdrop-blur-lg border-b border-white/10 shadow-lg shadow-primary/5 md:pl-[280px]">
        <div className="flex items-center gap-4">
          <span className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold tracking-tight text-primary md:hidden">
            AIVault
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button className="p-2 rounded-full text-on-surface-variant hover:bg-white/5 transition-colors">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="p-2 rounded-full text-on-surface-variant hover:bg-white/5 transition-colors">
            <span className="material-symbols-outlined">settings</span>
          </button>
          <div className="w-10 h-10 rounded-full bg-surface-container-high border border-white/10 overflow-hidden ml-2 cursor-pointer">
            <div className="w-full h-full bg-primary/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary">person</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow pt-[88px] md:pl-64 min-h-screen">
        <div className="max-w-[1280px] mx-auto px-6 py-12">
          {/* Hero Search Section */}
          <section className="mb-12 text-center relative z-10">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-[family-name:var(--font-space-grotesk)] text-5xl font-bold text-on-surface mb-4"
            >
              What can I help you build?
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-lg text-on-surface-variant mb-8 max-w-2xl mx-auto"
            >
              Access powerful AI tools, download media instantly, or analyze transcripts in seconds.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="max-w-3xl mx-auto relative group"
            >
              <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl group-hover:bg-primary/30 transition-all duration-500 z-0"></div>
              <div className="relative z-10 flex items-center bg-surface-container-low border border-white/10 rounded-full px-6 py-2 focus-within:border-secondary focus-within:shadow-[0_0_15px_rgba(93,230,255,0.2)] transition-all duration-300">
                <span className="material-symbols-outlined text-outline mr-4 text-[28px]">search</span>
                <input
                  className="w-full bg-transparent border-none text-on-surface text-lg focus:ring-0 placeholder:text-outline-variant py-3 outline-none"
                  placeholder="Ask or paste anything here..."
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
                <button
                  onClick={handleSearch}
                  className="ml-2 bg-primary text-on-primary rounded-full p-2 flex items-center justify-center hover:opacity-90 transition-opacity"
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
              className="flex flex-wrap justify-center gap-2 mt-6"
            >
              {["Summarize Text", "Extract Audio", "Generate Image"].map((chip) => (
                <span
                  key={chip}
                  className="px-4 py-1 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-[13px] font-semibold cursor-pointer hover:bg-secondary/25 transition-colors"
                >
                  {chip}
                </span>
              ))}
            </motion.div>
          </section>

          {/* Tools Bento Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {tools.map((tool, index) => (
              <motion.div
                key={tool.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index + 0.3 }}
              >
                <Link href={tool.href}>
                  <div className="glass-panel rounded-xl p-6 glow-hover transition-all duration-300 flex flex-col cursor-pointer group h-full">
                    <div className={`w-12 h-12 rounded-lg bg-${tool.color}/10 border border-${tool.color}/20 flex items-center justify-center mb-4 group-hover:bg-${tool.color}/20 transition-colors`}>
                      <span className={`material-symbols-outlined text-${tool.color} text-[28px]`}>
                        {tool.icon}
                      </span>
                    </div>
                    <h3 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold text-on-surface mb-2">
                      {tool.name}
                    </h3>
                    <p className="text-base text-on-surface-variant mb-4 flex-grow">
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
          <section className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 glass-panel rounded-xl p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold text-on-surface">
                  Recent Activity
                </h3>
                <button className="text-secondary text-[13px] font-semibold hover:underline">
                  View All
                </button>
              </div>
              <ul className="flex flex-col gap-2">
                {recentActivity.map((item, i) => (
                  <li key={i} className="flex items-center justify-between p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer">
                    <div className="flex items-center gap-4">
                      <span className="material-symbols-outlined text-outline-variant">{item.icon}</span>
                      <div>
                        <p className="text-base text-on-surface">{item.label}</p>
                        <p className="text-[13px] font-semibold text-on-surface-variant">{item.time}</p>
                      </div>
                    </div>
                    <span className="px-2 py-1 bg-surface-container-highest rounded text-xs text-on-surface-variant">
                      {item.tag}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="glass-panel rounded-xl p-6 flex flex-col justify-center items-center text-center">
              <div className="w-16 h-16 rounded-full bg-secondary/10 border border-secondary/30 flex items-center justify-center mb-4 relative">
                <div className="absolute inset-0 bg-secondary rounded-full blur-md opacity-20 animate-pulse"></div>
                <span className="material-symbols-outlined text-secondary text-[32px] relative z-10" style={{ fontVariationSettings: "'FILL' 1" }}>
                  bolt
                </span>
              </div>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-5xl font-bold text-on-surface mb-1">
                42
              </h2>
              <p className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-widest">
                Tasks completed today
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
