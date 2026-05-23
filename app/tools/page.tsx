"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layout } from "../components/Layout";
import { useGuestSession } from "../hooks/useGuestSession";

interface Tool {
  id: string;
  name: string;
  tagline: string;
  desc: string;
  icon: string;
  href: string;
  category: string;
  accent: string;
  badge: string;
  badgeStyle: "cyan" | "purple" | "green" | "orange";
  specs: { label: string; value: string }[];
  launchIcon: string;
  featured?: boolean;
  companion?: boolean;
}

const TOOLS: Tool[] = [
  {
    id: "downloader",
    name: "Social Downloader",
    tagline: "Any platform. Any format.",
    desc: "Download high-res content from Instagram, YouTube, TikTok, Twitter/X. 4K video, high-bitrate audio, bulk playlist extraction.",
    icon: "download",
    href: "/downloader",
    category: "download",
    accent: "#8A2BE2",
    badge: "FEATURED",
    badgeStyle: "purple",
    specs: [{ label: "Platforms", value: "15+" }, { label: "Max Quality", value: "4K UHD" }],
    launchIcon: "rocket_launch",
    featured: true,
  },
  {
    id: "chat",
    name: "AI Chat",
    tagline: "Think deeper. Work faster.",
    desc: "Intelligent conversation powered by Claude. Context-aware reasoning, code analysis, and multi-turn dialogue.",
    icon: "forum",
    href: "/chat",
    category: "ai",
    accent: "#00F0FF",
    badge: "PERSISTENT",
    badgeStyle: "cyan",
    specs: [{ label: "Model", value: "Claude 4" }, { label: "Context", value: "200K tokens" }],
    launchIcon: "send",
    companion: true,
  },
  {
    id: "transcript",
    name: "Transcription",
    tagline: "Speech to text. AI-perfect.",
    desc: "Transcribe audio and video to accurate text using AI. Built for lectures, meetings, and podcasts.",
    icon: "graphic_eq",
    href: "/transcript",
    category: "media",
    accent: "#00F0FF",
    badge: "ACTIVE",
    badgeStyle: "cyan",
    specs: [{ label: "Input", value: "MP3 · MP4" }, { label: "Output", value: "TXT · SRT" }],
    launchIcon: "mic",
  },
  {
    id: "spotify",
    name: "Spotify Downloader",
    tagline: "Your music. Offline.",
    desc: "Download tracks and full playlists from Spotify in high quality. Paste a link, get your music.",
    icon: "music_note",
    href: "/spotify",
    category: "download",
    accent: "#39FF14",
    badge: "ACTIVE",
    badgeStyle: "green",
    specs: [{ label: "Quality", value: "320 kbps" }, { label: "Playlists", value: "Supported" }],
    launchIcon: "headphones",
  },
  {
    id: "image",
    name: "Image Generation",
    tagline: "Text to art. Instantly.",
    desc: "Generate stunning AI imagery from text prompts. Photorealistic to abstract — push creative limits with diffusion models.",
    icon: "image",
    href: "/image",
    category: "ai",
    accent: "#8A2BE2",
    badge: "GEN_AI",
    badgeStyle: "purple",
    specs: [{ label: "Models", value: "3 Active" }, { label: "Format", value: "PNG · WebP" }],
    launchIcon: "auto_awesome",
  },
  {
    id: "image-tools",
    name: "Image Tools",
    tagline: "Compress. Resize. Convert.",
    desc: "Process images locally — compress, resize, convert, and crop. Zero uploads, maximum privacy.",
    icon: "photo_size_select_large",
    href: "/image-tools",
    category: "utilities",
    accent: "#39FF14",
    badge: "LOCAL",
    badgeStyle: "green",
    specs: [{ label: "Privacy", value: "Zero upload" }, { label: "Formats", value: "6 types" }],
    launchIcon: "tune",
  },
  {
    id: "video-converter",
    name: "Video Converter",
    tagline: "Convert. Trim. Export.",
    desc: "Server-side ffmpeg — MP4, MKV, WebM, AVI, MOV, GIF. Quality presets, trim, resolution scaling.",
    icon: "video_settings",
    href: "/video-converter",
    category: "media",
    accent: "#f97316",
    badge: "FFMPEG",
    badgeStyle: "orange",
    specs: [{ label: "Formats", value: "10 types" }, { label: "Max file", value: "500 MB" }],
    launchIcon: "transform",
  },
  {
    id: "document-converter",
    name: "Document Converter",
    tagline: "PDF, DOCX, PPTX, XLSX — any to any.",
    desc: "Convert between document formats with precision. PDF to DOCX, DOCX to PDF, spreadsheets, presentations — server-side with LibreOffice.",
    icon: "description",
    href: "/document-converter",
    category: "utilities",
    accent: "#10B981",
    badge: "NEW",
    badgeStyle: "green",
    specs: [{ label: "Formats", value: "10 types" }, { label: "Max file", value: "50 MB" }],
    launchIcon: "file_open",
  },
  {
    id: "prompt-builder",
    name: "Prompt Builder",
    tagline: "Precision prompts. Zero guesswork.",
    desc: "Craft production-ready AI prompts with category, tone, format, and length controls in seconds.",
    icon: "auto_fix_high",
    href: "/prompt-builder",
    category: "ai",
    accent: "#8A2BE2",
    badge: "ACTIVE",
    badgeStyle: "purple",
    specs: [{ label: "Works with", value: "Any AI" }, { label: "Templates", value: "20+" }],
    launchIcon: "edit_note",
  },
  {
    id: "script-writer",
    name: "Script Writer",
    tagline: "From idea to production script.",
    desc: "Generate full video scripts with hooks, sections, B-roll cues, and CTAs. Supports YouTube, TikTok, Reels, Podcasts, and more.",
    icon: "edit_note",
    href: "/script-writer",
    category: "ai",
    accent: "#7C3AED",
    badge: "NEW",
    badgeStyle: "purple",
    specs: [{ label: "Platforms", value: "6 types" }, { label: "Output", value: "TXT" }],
    launchIcon: "movie_edit",
  },
  {
    id: "subtitle",
    name: "Subtitle Generator",
    tagline: "Auto-captions. SRT ready.",
    desc: "Generate timestamped .srt subtitle files from YouTube, Facebook, or any media URL. Upload to any video editor instantly.",
    icon: "subtitles",
    href: "/subtitle",
    category: "creator",
    accent: "#F59E0B",
    badge: "NEW",
    badgeStyle: "orange",
    specs: [{ label: "Output", value: ".srt file" }, { label: "Sources", value: "3 types" }],
    launchIcon: "closed_caption",
  },
  {
    id: "repurpose",
    name: "Content Repurposer",
    tagline: "One post. Every platform.",
    desc: "Paste any content and instantly get it rewritten for Twitter/X, Instagram, LinkedIn, YouTube, TikTok, and email — all at once.",
    icon: "recycling",
    href: "/repurpose",
    category: "creator",
    accent: "#F43F5E",
    badge: "NEW",
    badgeStyle: "purple",
    specs: [{ label: "Platforms", value: "6 formats" }, { label: "Engine", value: "GPT-4o" }],
    launchIcon: "auto_awesome",
  },
  {
    id: "vocal-remover",
    name: "Vocal Remover",
    tagline: "Isolate. Separate. Create.",
    desc: "AI-powered stem separation. Get clean vocals and instrumental tracks from any audio or video file. Perfect for remixing and karaoke.",
    icon: "music_off",
    href: "/vocal-remover",
    category: "creator",
    accent: "#10B981",
    badge: "NEW",
    badgeStyle: "green",
    specs: [{ label: "Output", value: "2 stems" }, { label: "Max file", value: "100 MB" }],
    launchIcon: "multitrack_audio",
  },
];

// Fix 4: pre-compute counts so filter pills show "GEN_AI · 3" etc.
const CATEGORY_COUNTS: Record<string, number> = {
  all:       TOOLS.length,
  ai:        TOOLS.filter(t => t.category === "ai").length,
  download:  TOOLS.filter(t => t.category === "download").length,
  media:     TOOLS.filter(t => t.category === "media").length,
  utilities: TOOLS.filter(t => t.category === "utilities").length,
  creator:   TOOLS.filter(t => t.category === "creator").length,
};

const FILTERS = [
  { id: "all",       label: "ALL" },
  { id: "ai",        label: "GEN_AI" },
  { id: "creator",   label: "CREATOR" },
  { id: "download",  label: "DOWNLOAD" },
  { id: "media",     label: "MEDIA" },
  { id: "utilities", label: "UTILITIES" },
];

// Fix 7 + 8: accurate stats, plain language
const STATS = [
  { value: `${TOOLS.length}`, label: "MODULES ONLINE", accent: "#00F0FF" },
  { value: "FREE",            label: "NO_SIGNUP",       accent: "#39FF14" },
  { value: "ZERO",            label: "NO_TRACKING",     accent: "#8A2BE2" },
  { value: "24/7",            label: "UPTIME",          accent: "#00F0FF" },
];

const BADGE_CONFIG = {
  cyan:   { bg: "rgba(0,240,255,0.1)",   border: "rgba(0,240,255,0.3)",   text: "#00F0FF", glow: "rgba(0,240,255,0.25)"   },
  purple: { bg: "rgba(138,43,226,0.14)", border: "rgba(138,43,226,0.38)", text: "#b06ef5", glow: "rgba(138,43,226,0.25)"  },
  green:  { bg: "rgba(57,255,20,0.1)",   border: "rgba(57,255,20,0.3)",   text: "#39FF14", glow: "rgba(57,255,20,0.25)"   },
  orange: { bg: "rgba(249,115,22,0.1)",  border: "rgba(249,115,22,0.35)", text: "#f97316", glow: "rgba(249,115,22,0.25)"  },
};

const gridVariants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
  exit:    { opacity: 0, transition: { duration: 0.12 } },
};
const itemVariants = {
  hidden:  { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 280, damping: 26 } },
  exit:    { opacity: 0, y: -10, transition: { duration: 0.12 } },
};

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ToolsPage() {
  useGuestSession();
  const pathname = usePathname(); // Fix 5
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const featuredTool  = TOOLS.find(t => t.featured)!;
  const companionTool = TOOLS.find(t => t.companion)!;
  const otherTools    = TOOLS.filter(t => !t.featured && !t.companion);
  const isFiltered    = filter !== "all" || !!search;

  const filteredTools = TOOLS
    .filter(t => filter === "all" || t.category === filter)
    .filter(t =>
      !search ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.tagline.toLowerCase().includes(search.toLowerCase()) ||
      t.desc.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <Layout title="Tool Directory">
      <main
        className="flex-1 overflow-auto bg-background"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.022) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      >
        {/* Fix 10: max-w-[1280px] */}
        <div className="max-w-[1280px] mx-auto px-4 md:px-10 py-8 md:py-12">

          {/* ── HEADER ──────────────────────────────────────────────────────── */}
          <section className="mb-8 md:mb-10">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 mb-5 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-widest"
            >
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#39FF14", boxShadow: "0 0 6px #39FF14" }} />
              <span style={{ color: "#39FF14" }}>SYS_ONLINE</span>
              <span className="text-on-surface-variant/30">|</span>
              <span className="text-on-surface-variant/50">{TOOLS.length} MODULES LOADED</span>
              <span className="text-on-surface-variant/30">|</span>
              <span className="text-on-surface-variant/40">LAZYWIZARD v2.0</span>
            </motion.div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <motion.h1
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.05 }}
                  className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface leading-tight mb-2"
                >
                  Tool{" "}
                  <span style={{ color: "#00F0FF", textShadow: "0 0 20px rgba(0,240,255,0.45)" }}>
                    Directory
                  </span>
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.1 }}
                  className="text-base text-on-surface-variant max-w-lg leading-relaxed"
                >
                  High-performance AI utilities for creators, developers, and power users.
                </motion.p>
              </div>

              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.12 }}
                className="flex flex-col gap-2.5 shrink-0"
              >
                {/* Search */}
                <div className="relative">
                  <span
                    className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[16px] pointer-events-none select-none transition-colors duration-200"
                    style={{ color: search ? "#00F0FF" : "rgba(185,202,203,0.4)" }}
                  >
                    search
                  </span>
                  <input
                    ref={searchRef}
                    type="text"
                    placeholder="Search modules... (Cmd+K)"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="h-9 rounded-lg pl-10 pr-16 text-xs outline-none transition-all duration-200 w-full sm:w-[240px] bg-white/[0.04] border text-on-surface placeholder:text-on-surface-variant/40 font-[family-name:var(--font-geist-mono)]"
                    style={{
                      borderColor: search ? "rgba(0,240,255,0.4)" : "rgba(255,255,255,0.1)",
                      boxShadow: search ? "0 0 0 2px rgba(0,240,255,0.07)" : "none",
                    }}
                  />
                  {search ? (
                    <button
                      onClick={() => { setSearch(""); searchRef.current?.focus(); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50 hover:text-on-surface transition-colors"
                      aria-label="Clear search"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  ) : (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-1 pointer-events-none">
                      <kbd className="px-1 py-0.5 rounded text-[9px] bg-white/[0.06] border border-white/10 text-on-surface-variant/50 font-[family-name:var(--font-geist-mono)]">CMD</kbd>
                      <kbd className="px-1 py-0.5 rounded text-[9px] bg-white/[0.06] border border-white/10 text-on-surface-variant/50 font-[family-name:var(--font-geist-mono)]">K</kbd>
                    </div>
                  )}
                </div>

                {/* Fix 4: filter pills with counts */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {FILTERS.map(f => {
                    const active = filter === f.id;
                    const count = CATEGORY_COUNTS[f.id];
                    return (
                      <button
                        key={f.id}
                        onClick={() => setFilter(f.id)}
                        className="px-3 py-1 rounded text-[10px] font-[family-name:var(--font-geist-mono)] uppercase tracking-widest transition-all duration-200 flex items-center gap-1.5"
                        style={{
                          background: active ? "rgba(0,240,255,0.1)" : "rgba(255,255,255,0.04)",
                          border: `1px solid ${active ? "rgba(0,240,255,0.4)" : "rgba(255,255,255,0.1)"}`,
                          color: active ? "#00F0FF" : undefined,
                          boxShadow: active ? "0 0 10px rgba(0,240,255,0.1)" : "none",
                        }}
                      >
                        <span className={active ? "" : "text-on-surface-variant/60"}>{f.label}</span>
                        <span
                          className="text-[9px] leading-none"
                          style={{ color: active ? "rgba(0,240,255,0.7)" : "rgba(185,202,203,0.3)" }}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          </section>

          {/* ── GRID ────────────────────────────────────────────────────────── */}
          {/* Fix 1: mode="popLayout" so layoutId transitions actually fire     */}
          {/* Fix 2: key only on filter, not search — prevents per-keystroke remount */}
          <LayoutGroup id="tools-grid">
            <AnimatePresence mode="popLayout">
              {isFiltered ? (
                <motion.div
                  key={isFiltered ? filter : "bento"}
                  variants={gridVariants} initial="hidden" animate="visible" exit="exit"
                >
                  {filteredTools.length === 0 ? (
                    <EmptyState onClear={() => { setFilter("all"); setSearch(""); }} hasSearch={!!search} />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                      {filteredTools.map(tool => (
                        <motion.div key={tool.id} variants={itemVariants} layout layoutId={`card-${tool.id}`}>
                          <ToolCard tool={tool} isActive={pathname === tool.href} />
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="bento"
                  variants={gridVariants} initial="hidden" animate="visible" exit="exit"
                  className="grid grid-cols-1 md:grid-cols-12 gap-5"
                >
                  <motion.div variants={itemVariants} className="md:col-span-8" layout layoutId={`card-${featuredTool.id}`}>
                    <FeaturedCard tool={featuredTool} isActive={pathname === featuredTool.href} />
                  </motion.div>
                  <motion.div variants={itemVariants} className="md:col-span-4" layout layoutId={`card-${companionTool.id}`}>
                    <CompanionCard tool={companionTool} isActive={pathname === companionTool.href} />
                  </motion.div>
                  {otherTools.map(tool => (
                    <motion.div key={tool.id} variants={itemVariants} className="md:col-span-4" layout layoutId={`card-${tool.id}`}>
                      <ToolCard tool={tool} isActive={pathname === tool.href} />
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </LayoutGroup>

          {/* ── STATS FOOTER ────────────────────────────────────────────────── */}
          <footer className="mt-20 pt-12 pb-4 border-t border-white/[0.06]">
            <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-widest text-on-surface-variant/30 mb-8 flex items-center gap-2">
              <span>──</span><span>SYSTEM_TELEMETRY</span><span>──</span>
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {STATS.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ delay: i * 0.08, duration: 0.4 }}
                >
                  <p
                    className="font-[family-name:var(--font-space-grotesk)] text-[2.2rem] font-bold leading-none mb-1.5"
                    style={{ color: s.accent, textShadow: `0 0 20px ${s.accent}50` }}
                  >
                    {s.value}
                  </p>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-widest text-on-surface-variant/50">
                    {s.label}
                  </p>
                </motion.div>
              ))}
            </div>
          </footer>

        </div>
      </main>
    </Layout>
  );
}

// ─── StatusBadge ──────────────────────────────────────────────────────────────
function StatusBadge({ badge, cfg, pulse }: { badge: string; cfg: typeof BADGE_CONFIG["cyan"]; pulse?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-wider"
      style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.text }}
    >
      {pulse && (
        <span className="w-1.5 h-1.5 rounded-full animate-pulse shrink-0" style={{ background: cfg.text, boxShadow: `0 0 4px ${cfg.glow}` }} />
      )}
      {badge}
    </span>
  );
}

// ─── ToolCard ─────────────────────────────────────────────────────────────────
function ToolCard({ tool, isActive }: { tool: Tool; isActive: boolean }) {
  const cfg = BADGE_CONFIG[tool.badgeStyle];
  const pulse = tool.badge !== "LOCAL" && tool.badge !== "FEATURED";

  return (
    <Link href={tool.href} className="block h-full group" aria-label={tool.name}>
      <motion.div
        whileHover={{
          y: -4,
          borderColor: cfg.border,
          boxShadow: `0 0 48px -12px ${cfg.glow}`,
        }}
        transition={{
          type: "spring", stiffness: 380, damping: 30,
          borderColor: { duration: 0.22, ease: "easeOut" },
          boxShadow: { duration: 0.22, ease: "easeOut" },
        }}
        className="glass-panel relative h-full overflow-hidden rounded-2xl flex flex-col"
      >
        {/* Corner glow */}
        <div
          className="absolute -right-8 -top-8 w-40 h-40 rounded-full blur-3xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700"
          style={{ background: `${tool.accent}12` }}
        />

        <div className="relative z-10 flex flex-col h-full p-6">
          {/* Icon + badge */}
          <div className="flex items-start justify-between mb-5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${tool.accent}12`, border: `1px solid ${tool.accent}28` }}
            >
              <span
                className="material-symbols-outlined text-[24px]"
                style={{ color: tool.accent, fontVariationSettings: "'FILL' 1" }}
              >
                {tool.icon}
              </span>
            </div>
            <StatusBadge badge={tool.badge} cfg={cfg} pulse={pulse} />
          </div>

          {/* Name + tagline */}
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-bold text-on-surface leading-tight mb-1">
            {tool.name}
          </h3>
          <p className="font-[family-name:var(--font-geist-mono)] text-[11px] mb-4 tracking-wide" style={{ color: tool.accent }}>
            {tool.tagline}
          </p>

          {/* Description */}
          <p className="text-sm text-on-surface-variant leading-relaxed flex-1 line-clamp-2">
            {tool.desc}
          </p>

          {/* Specs — horizontal, no label stacking */}
          <div className="flex items-center gap-5 mt-5 pt-4 border-t border-white/[0.06]">
            {tool.specs.map((s, i) => (
              <div key={s.label} className="flex items-center gap-5">
                {i > 0 && <span className="w-px h-3 bg-white/10 shrink-0" />}
                <div>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[9px] uppercase tracking-widest text-on-surface-variant/35 mb-0.5">
                    {s.label}
                  </p>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[12px] font-medium" style={{ color: tool.accent }}>
                    {s.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA — right-aligned pill */}
          <div className="mt-4 flex justify-end">
            {isActive ? (
              <span
                className="font-[family-name:var(--font-geist-mono)] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] uppercase tracking-widest"
                style={{ background: `${tool.accent}16`, border: `1px solid ${tool.accent}50`, color: tool.accent }}
              >
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: tool.accent }} />
                Open
              </span>
            ) : (
              <span
                className="font-[family-name:var(--font-geist-mono)] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] uppercase tracking-widest transition-all duration-200"
                style={{ background: `${tool.accent}0e`, border: `1px solid ${tool.accent}30`, color: tool.accent }}
              >
                <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>{tool.launchIcon}</span>
                Launch
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

// ─── FeaturedCard ─────────────────────────────────────────────────────────────
function FeaturedCard({ tool, isActive }: { tool: Tool; isActive: boolean }) {
  const cfg = BADGE_CONFIG[tool.badgeStyle];
  const platforms = [
    { icon: "play_circle",   color: "#ff4444", x: "12%", y: "18%" },
    { icon: "photo_camera",  color: "#c13584", x: "52%", y: "13%" },
    { icon: "music_note",    color: "#dddddd", x: "28%", y: "60%" },
    { icon: "tag",           color: "#1d9bf0", x: "67%", y: "26%" },
    { icon: "smart_display", color: "#ff4500", x: "61%", y: "61%" },
    { icon: "telegram",      color: "#0088cc", x: "82%", y: "15%" },
  ];

  return (
    // Fix 9: aria-label
    <Link href={tool.href} className="block h-full group" aria-label={tool.name}>
      {/* Fix 6: whileHover for border/shadow */}
      <motion.div
        whileHover={{
          y: -3,
          borderColor: "rgba(138,43,226,0.4)",
          boxShadow: "0 0 60px -15px rgba(138,43,226,0.18)",
        }}
        transition={{
          type: "spring", stiffness: 320, damping: 28,
          borderColor: { duration: 0.25, ease: "easeOut" },
          boxShadow: { duration: 0.25, ease: "easeOut" },
        }}
        className="glass-panel relative h-full overflow-hidden rounded-2xl"
        style={{ minHeight: "320px" }}
      >
        {/* Floating platforms — constrained to right 40% to avoid text overlap */}
        <div className="absolute top-0 right-0 w-[40%] h-full overflow-hidden pointer-events-none select-none">
          {/* Fix 3: use var(--background) directly — correct CSS variable, no wrong fallback */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, var(--background) 0%, rgba(5,5,5,0.5) 40%, transparent 100%)" }} />
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 70% 50%, rgba(138,43,226,0.07) 0%, transparent 65%)" }} />
          <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(rgba(138,43,226,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(138,43,226,0.04) 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
          {platforms.map((p, i) => (
            <motion.div key={p.icon} className="absolute" style={{ left: p.x, top: p.y }}
              animate={{ y: [0, -8, 0], opacity: [0.4, 0.72, 0.4] }}
              transition={{ delay: i * 0.4, repeat: Infinity, duration: 3.5 + i * 0.3, ease: "easeInOut" }}
            >
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${p.color}14`, border: `1px solid ${p.color}30`, backdropFilter: "blur(6px)" }}>
                <span className="material-symbols-outlined text-[20px]" style={{ color: p.color, fontVariationSettings: "'FILL' 1" }}>{p.icon}</span>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="relative z-10 flex flex-col h-full p-6 md:p-10">
          {/* Badge row */}
          <div className="flex items-center gap-3 mb-8">
            <StatusBadge badge={tool.badge} cfg={cfg} pulse />
          </div>

          {/* Icon + heading */}
          <div className="flex items-center gap-4 mb-5">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "rgba(138,43,226,0.12)", border: "1px solid rgba(138,43,226,0.24)" }}>
              <span className="material-symbols-outlined text-[30px]" style={{ color: "#b06ef5", fontVariationSettings: "'FILL' 1" }}>{tool.icon}</span>
            </div>
            <div>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl md:text-3xl font-bold text-on-surface leading-tight">
                {tool.name}
              </h2>
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] mt-1 tracking-wide" style={{ color: "#b06ef5" }}>
                {tool.tagline}
              </p>
            </div>
          </div>

          <p className="text-sm text-on-surface-variant leading-relaxed max-w-md mb-8">{tool.desc}</p>

          {/* Specs — horizontal inline */}
          <div className="flex items-center gap-6 mb-8 pt-5 border-t border-white/[0.06]">
            {tool.specs.map((s, i) => (
              <div key={s.label} className="flex items-center gap-6">
                {i > 0 && <span className="w-px h-4 bg-white/10 shrink-0" />}
                <div>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[9px] uppercase tracking-widest text-on-surface-variant/35 mb-1">{s.label}</p>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[13px] font-medium" style={{ color: "#b06ef5" }}>{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA — Online left, Launch right */}
          <div className="mt-auto flex items-center justify-between">
            <span className="font-[family-name:var(--font-geist-mono)] flex items-center gap-1.5 text-[11px] text-on-surface-variant/35">
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#39FF14", boxShadow: "0 0 5px #39FF14" }} />
              Online
            </span>
            {isActive ? (
              <span
                className="font-[family-name:var(--font-geist-mono)] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[11px] uppercase tracking-widest"
                style={{ background: "rgba(138,43,226,0.16)", border: "1px solid rgba(138,43,226,0.5)", color: "#b06ef5" }}
              >
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#b06ef5" }} />
                Open
              </span>
            ) : (
              <span
                className="font-[family-name:var(--font-geist-mono)] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[11px] uppercase tracking-widest transition-all duration-200"
                style={{ background: "rgba(138,43,226,0.1)", border: "1px solid rgba(138,43,226,0.3)", color: "#b06ef5" }}
              >
                <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>{tool.launchIcon}</span>
                Launch
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

// ─── CompanionCard ────────────────────────────────────────────────────────────
function CompanionCard({ tool, isActive }: { tool: Tool; isActive: boolean }) {
  const cfg = BADGE_CONFIG[tool.badgeStyle];

  return (
    // Fix 9: aria-label
    <Link href={tool.href} className="block h-full group" aria-label={tool.name}>
      {/* Fix 6: whileHover for border/shadow */}
      <motion.div
        whileHover={{
          y: -3,
          borderColor: "rgba(0,240,255,0.35)",
          boxShadow: "0 0 40px -10px rgba(0,240,255,0.14)",
        }}
        transition={{
          type: "spring", stiffness: 360, damping: 28,
          borderColor: { duration: 0.25, ease: "easeOut" },
          boxShadow: { duration: 0.25, ease: "easeOut" },
        }}
        className="glass-panel relative h-full overflow-hidden rounded-2xl flex flex-col"
        style={{ minHeight: "320px" }}
      >
        <div className="absolute top-0 inset-x-0 h-24 pointer-events-none" style={{ background: "linear-gradient(180deg, rgba(0,240,255,0.05) 0%, transparent 100%)" }} />
        <div className="absolute -left-6 -top-6 w-32 h-32 rounded-full blur-3xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ background: "rgba(0,240,255,0.09)" }} />

        <div className="relative z-10 flex flex-col h-full p-6">
          {/* Badge */}
          <div className="mb-6">
            <StatusBadge badge={tool.badge} cfg={cfg} pulse />
          </div>

          {/* Icon */}
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5" style={{ background: "rgba(0,240,255,0.08)", border: "1px solid rgba(0,240,255,0.18)" }}>
            <span className="material-symbols-outlined text-[26px]" style={{ color: "#00F0FF", fontVariationSettings: "'FILL' 1" }}>{tool.icon}</span>
          </div>

          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-on-surface leading-tight mb-1">
            {tool.name}
          </h2>
          <p className="font-[family-name:var(--font-geist-mono)] text-[11px] mb-4 tracking-wide" style={{ color: "#00F0FF" }}>
            {tool.tagline}
          </p>
          <p className="text-sm text-on-surface-variant leading-relaxed flex-1 line-clamp-3">{tool.desc}</p>

          {/* Specs — horizontal */}
          <div className="flex items-center gap-5 mt-5 pt-4 border-t border-white/[0.06]">
            {tool.specs.map((s, i) => (
              <div key={s.label} className="flex items-center gap-5">
                {i > 0 && <span className="w-px h-3 bg-white/10 shrink-0" />}
                <div>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[9px] uppercase tracking-widest text-on-surface-variant/35 mb-0.5">{s.label}</p>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[12px] font-medium" style={{ color: "#00F0FF" }}>{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA — right-aligned pill */}
          <div className="mt-5 flex justify-end">
            {isActive ? (
              <span
                className="font-[family-name:var(--font-geist-mono)] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] uppercase tracking-widest"
                style={{ background: "rgba(0,240,255,0.09)", border: "1px solid rgba(0,240,255,0.45)", color: "#00F0FF" }}
              >
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#00F0FF" }} />
                Open
              </span>
            ) : (
              <span
                className="font-[family-name:var(--font-geist-mono)] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] uppercase tracking-widest transition-all duration-200"
                style={{ background: "rgba(0,240,255,0.04)", border: "1px solid rgba(0,240,255,0.2)", color: "#00F0FF" }}
              >
                <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>{tool.launchIcon}</span>
                Launch
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
function EmptyState({ hasSearch, onClear }: { hasSearch: boolean; onClear: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-32 text-center"
    >
      <div className="glass-panel w-16 h-16 rounded-2xl flex items-center justify-center mb-4">
        <span className="material-symbols-outlined text-[28px] text-on-surface-variant/20">search_off</span>
      </div>
      <p className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface mb-1">
        No modules found
      </p>
      <p className="font-[family-name:var(--font-geist-mono)] text-[11px] text-on-surface-variant/50 mb-6 tracking-wide">
        {hasSearch ? "// try a different query" : "// no modules in this category"}
      </p>
      <button
        onClick={onClear}
        className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-widest px-4 py-1.5 rounded-lg transition-colors"
        style={{ color: "#00F0FF", border: "1px solid rgba(0,240,255,0.25)", background: "rgba(0,240,255,0.06)" }}
      >
        CLEAR_FILTERS
      </button>
    </motion.div>
  );
}
