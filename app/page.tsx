"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Menu, X } from "lucide-react";
import { Logo } from "./components/Logo";
import { ToolSelectorModal } from "./components/ToolSelectorModal";

const tools = [
  {
    id: "chat",
    name: "AI Chat",
    description: "Ask, write, code and brainstorm.",
    icon: "forum",
    href: "/chat",
    badge: "GPT-4o",
    gradient: "from-violet-500 to-indigo-600",
  },
  {
    id: "prompt-builder",
    name: "Prompt Builder",
    description: "Craft precision AI prompts in seconds.",
    icon: "auto_fix_high",
    href: "/prompt-builder",
    badge: "New",
    gradient: "from-purple-500 to-violet-600",
  },
  {
    id: "image",
    name: "Image Generator",
    description: "Create visuals from text prompts.",
    icon: "image",
    href: "/image",
    badge: "DALL-E",
    gradient: "from-pink-500 to-rose-600",
  },
  {
    id: "transcript",
    name: "Media Transcript",
    description: "Turn audio or video into text.",
    icon: "graphic_eq",
    href: "/transcript",
    badge: "Whisper",
    gradient: "from-amber-500 to-orange-600",
  },
  {
    id: "downloader",
    name: "Social Downloader",
    description: "Download videos, audio and images.",
    icon: "download",
    href: "/downloader",
    badge: "yt-dlp",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    id: "spotify",
    name: "Spotify Downloader",
    description: "Process Spotify music links.",
    icon: "music_note",
    href: "/spotify",
    badge: "Playlists",
    gradient: "from-cyan-500 to-blue-600",
  },
  {
    id: "image-tools",
    name: "Image Tools",
    description: "Compress, resize, convert & crop for social.",
    icon: "photo_size_select_large",
    href: "/image-tools",
    badge: "Client-side",
    gradient: "from-emerald-500 to-teal-600",
  },
];

interface UsageData {
  total: number;
  limit: number;
  remaining: number;
  tier: string;
}

export default function HomePage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTool, setSelectedTool] = useState("");
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toolModalOpen, setToolModalOpen] = useState(false);

  useEffect(() => {
    fetch("/api/usage/today")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setUsage(data);
      })
      .catch(() => {});
  }, []);

  const handleStart = () => {
    const query = searchQuery.trim();
    if (selectedTool) {
      const tool = tools.find((t) => t.id === selectedTool);
      if (tool) {
        if (query) {
          router.push(`${tool.href}?q=${encodeURIComponent(query)}`);
        } else {
          router.push(tool.href);
        }
      }
    } else if (query) {
      router.push(`/chat?q=${encodeURIComponent(query)}`);
    }
  };

  const selectedToolName =
    tools.find((t) => t.id === selectedTool)?.name || "Select Tool";

  const isAuthenticated = status === "authenticated";
  const isGuest = status === "unauthenticated";

  const navLinks = [
    { label: "Tools", href: "/tools" },
    { label: "Pricing", href: "/pricing" },
    ...(isAuthenticated ? [{ label: "Dashboard", href: "/dashboard" }] : []),
  ];

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute w-[600px] h-[600px] bg-[radial-gradient(circle,rgba(110,56,255,0.15)_0%,rgba(11,15,25,0)_70%)] rounded-full -top-[200px] -left-[200px] pointer-events-none" />
      <div className="absolute w-[600px] h-[600px] bg-[radial-gradient(circle,rgba(66,133,244,0.1)_0%,rgba(11,15,25,0)_70%)] rounded-full top-[20%] -right-[200px] pointer-events-none" />
      <div className="absolute w-[600px] h-[600px] bg-[radial-gradient(circle,rgba(110,56,255,0.12)_0%,rgba(11,15,25,0)_70%)] rounded-full -bottom-[300px] left-[20%] pointer-events-none" />

      {/* Mobile menu overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="absolute right-0 top-0 bottom-0 w-64 bg-surface-container/95 backdrop-blur-xl border-l border-white/10 p-6 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-8">
                <span className="text-lg font-bold tracking-tight">Menu</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg bg-white/5 border border-white/10 text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex flex-col gap-2 flex-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-4 py-3 rounded-xl text-white/80 hover:text-white hover:bg-white/5 transition-colors font-medium"
                  >
                    {link.label}
                  </Link>
                ))}
                {!isAuthenticated && (
                  <>
                    <div className="h-px bg-white/10 my-2" />
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-4 py-3 rounded-xl text-white/80 hover:text-white hover:bg-white/5 transition-colors font-medium"
                    >
                      Login
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-4 py-3 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold text-center"
                    >
                      Start Free
                    </Link>
                  </>
                )}
              </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tool Selector Modal */}
      <ToolSelectorModal
        isOpen={toolModalOpen}
        onClose={() => setToolModalOpen(false)}
        tools={tools}
        selectedTool={selectedTool}
        onSelect={(id) => setSelectedTool(id)}
      />

      {/* Header */}
      <header className="w-full px-4 md:px-6 py-3 md:py-4 flex items-center justify-between z-10 border-b border-white/5 bg-surface/80 backdrop-blur-md sticky top-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
            <Logo className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg md:text-xl font-bold tracking-tight">LazyWizard</span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
          <Link href="/tools" className="hover:text-white transition-colors">Tools</Link>
          <Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link>
          {isAuthenticated && (
            <Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {/* Mobile: single account action */}
          {isAuthenticated ? (
            <Link
              href="/user"
              className="md:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-white"
            >
              <span className="material-symbols-outlined text-[18px]">person</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="md:hidden px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white font-medium"
            >
              Login
            </Link>
          )}

          {/* Desktop auth buttons */}
          {isAuthenticated ? (
            <div className="hidden md:flex items-center gap-3">
              <Link
                href="/dashboard"
                className="px-5 py-2 text-sm font-medium text-white hover:bg-white/10 rounded-lg transition-colors border border-white/10"
              >
                Dashboard
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="px-5 py-2 text-sm font-medium text-gray-300 hover:text-white border border-white/10 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <Link
                href="/login"
                className="px-5 py-2 text-sm font-medium text-white hover:bg-white/10 rounded-lg transition-colors border border-white/10"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-violet-500 to-blue-500 rounded-lg shadow-lg shadow-violet-500/20 hover:opacity-90 transition-opacity"
              >
                Start Free
              </Link>
            </div>
          )}

          {/* Mobile hamburger — only on md and below */}
          <button
            className="md:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex-grow flex flex-col items-center px-4 pt-6 md:pt-20 pb-12 md:pb-16 w-full max-w-7xl mx-auto z-10">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mb-6 md:mb-12">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight mb-3 md:mb-6"
          >
            All Your{" "}
            <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
              Tools
            </span>{" "}
            in One Place
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-base md:text-xl text-gray-400 mb-3 md:mb-4"
          >
            Smart tools for lazy tasks. Let AI do the boring work.
          </motion.p>

          {/* Usage pill — visible on mobile too */}
          {usage && isGuest && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/5 text-sm text-gray-300 mx-auto"
            >
              <span className="material-symbols-outlined text-blue-400 text-[18px]">
                data_usage
              </span>
              <span>
                Free uses left today:{" "}
                <span className="text-blue-400 font-semibold">
                  {usage.remaining}/{usage.limit}
                </span>
              </span>
            </motion.div>
          )}
        </div>

        {/* === MOBILE TOOL LAUNCHER (stacked vertical) === */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="w-full max-w-4xl mb-8 md:mb-10"
        >
          {/* Desktop: glass card with gradient border + inner glow */}
          <div className="hidden md:block relative group">
            <div className="absolute inset-[-2px] rounded-[20px] bg-gradient-to-r from-violet-500 to-blue-500 opacity-80 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="relative bg-surface-container/90 backdrop-blur-xl rounded-[18px] overflow-hidden border border-outline-variant/10">
              {/* Inner glow on hover */}
              <div className="absolute inset-0 bg-gradient-to-b from-violet-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              <div className="relative flex flex-row items-center p-2 gap-2">
                <div className="flex-grow flex items-center px-4 h-14">
                  <span className="material-symbols-outlined text-gray-400 mr-3 shrink-0 text-[20px]">link</span>
                  <input
                    className="w-full bg-transparent border-none text-white placeholder-gray-500 text-base focus:ring-0 px-0 h-full outline-none"
                    placeholder="Paste a link, text, or ask anything..."
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleStart()}
                  />
                </div>
                <div className="w-[1px] h-8 bg-gray-700/50" />
                <div className="flex items-center px-2 gap-4 h-14">
                  <button
                    onClick={() => setToolModalOpen(true)}
                    className="relative flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-sm font-medium hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">expand_more</span>
                    {selectedToolName}
                  </button>
                  <button
                    onClick={handleStart}
                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold py-3 px-8 rounded-xl shrink-0 shadow-lg shadow-blue-500/20 hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
                  >
                    <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                    Start Now
                  </button>
                </div>
              </div>
              {/* Bottom trust strip */}
              <div className="flex items-center justify-between px-6 py-3 border-t border-white/[0.06] text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-violet-400 text-[16px]">check_circle</span>
                  <span>No signup required</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-400 text-[16px]">lock</span>
                  <span>Private &amp; Secure</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-violet-400 text-[16px]">bolt</span>
                  <span>Instant results</span>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile: stacked vertical layout */}
          <div className="md:hidden relative">
            <div className="absolute inset-[-1px] rounded-[20px] bg-gradient-to-r from-violet-500 to-blue-500 opacity-70" />
            <div className="relative flex flex-col bg-surface-container/90 backdrop-blur-xl rounded-[18px] p-3 gap-2">
              {/* Input field */}
              <div className="flex items-center px-3 py-2.5">
                <span className="material-symbols-outlined text-gray-400 mr-2 shrink-0 text-[18px]">
                  link
                </span>
                <input
                  className="w-full bg-transparent border-none text-white placeholder-gray-500 text-sm focus:ring-0 px-0 outline-none"
                  placeholder="Paste a link, text, or ask anything..."
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleStart()}
                />
              </div>

              {/* Divider */}
              <div className="w-full h-px bg-gray-700/50" />

              {/* Tool selector trigger */}
              <button
                onClick={() => setToolModalOpen(true)}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-sm font-medium active:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">
                    {selectedTool
                      ? tools.find((t) => t.id === selectedTool)?.icon || "apps"
                      : "apps"}
                  </span>
                  <span className={selectedTool ? "text-white" : "text-gray-400"}>
                    {selectedToolName}
                  </span>
                </div>
                <span className="material-symbols-outlined text-[18px] text-gray-500">
                  expand_more
                </span>
              </button>

              {/* Start button — full width */}
              <button
                onClick={handleStart}
                className="flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold py-3 px-4 rounded-xl w-full shadow-lg shadow-blue-500/20 hover:opacity-90 transition-opacity active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                Start
              </button>
            </div>
          </div>
        </motion.div>

        {/* Trust Row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="w-full max-w-md md:max-w-4xl mx-auto mb-10 md:mb-20"
        >
          {/* Mobile: 2-column grid */}
          <div className="grid grid-cols-2 gap-3 md:hidden">
            {[
              { icon: "shield", text: "Fast & Secure", color: "text-blue-400" },
              { icon: "person", text: "No Signup Required", color: "text-gray-400" },
              { icon: "devices", text: "Works on All Devices", color: "text-blue-400" },
              { icon: "lock", text: "Private", color: "text-gray-400" },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-2 text-xs text-gray-400 bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2.5"
              >
                <span className={`material-symbols-outlined ${item.color} text-[16px]`}>
                  {item.icon}
                </span>
                <span className="font-medium">{item.text}</span>
              </div>
            ))}
          </div>

          {/* Desktop: horizontal row with dividers */}
          <div className="hidden md:flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm text-gray-400">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-400 text-[18px]">
                shield
              </span>
              <span>Fast & Secure</span>
            </div>
            <div className="w-[1px] h-5 bg-gray-700/50" />
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-gray-400 text-[18px]">
                person
              </span>
              <span>No Signup Required</span>
            </div>
            <div className="w-[1px] h-5 bg-gray-700/50" />
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-400 text-[18px]">
                devices
              </span>
              <span>Works on All Devices</span>
            </div>
            <div className="w-[1px] h-5 bg-gray-700/50" />
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-gray-400 text-[18px]">
                lock
              </span>
              <span>Private</span>
            </div>
          </div>
        </motion.div>

        {/* How it Works */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="w-full max-w-5xl mb-12 md:mb-20"
        >
          <div className="text-center mb-8 md:mb-12">
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl md:text-3xl font-bold text-white mb-3">
              How it works
            </h2>
            <p className="text-gray-400">Three simple steps to execute complex tasks.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: "1",
                color: "text-violet-400",
                border: "hover:border-violet-500/30",
                bg: "bg-violet-500/5 group-hover:bg-violet-500/10",
                numBorder: "group-hover:border-violet-500/50",
                title: "Select a Tool",
                desc: "Choose from our curated suite of AI utilities designed for creators and developers.",
              },
              {
                num: "2",
                color: "text-cyan-400",
                border: "hover:border-cyan-500/30",
                bg: "bg-cyan-500/5 group-hover:bg-cyan-500/10",
                numBorder: "group-hover:border-cyan-500/50",
                title: "Input Data",
                desc: "Paste a URL, upload a file, or enter a text prompt. Our system automatically detects the format.",
              },
              {
                num: "3",
                color: "text-violet-400",
                border: "hover:border-violet-500/30",
                bg: "bg-violet-500/5 group-hover:bg-violet-500/10",
                numBorder: "group-hover:border-violet-500/50",
                title: "Get Results",
                desc: "Instantly view, download, or further process your generated content in the secure vault.",
              },
            ].map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45 + i * 0.08 }}
                className={`relative rounded-2xl p-7 flex flex-col items-start border border-white/[0.08] ${step.border} transition-all duration-300 overflow-hidden group bg-surface-container/40`}
              >
                <div className={`absolute top-0 right-0 w-32 h-32 rounded-bl-full -z-0 transition-colors ${step.bg}`} />
                <div className={`w-12 h-12 rounded-full bg-surface-container/60 flex items-center justify-center border border-white/10 mb-6 transition-colors ${step.numBorder} relative z-10`}>
                  <span className={`font-bold text-xl ${step.color}`}>{step.num}</span>
                </div>
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white mb-3 relative z-10">{step.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed relative z-10">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Popular Tools */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="w-full max-w-5xl mb-10 md:mb-16"
        >
          <h2 className="text-xl md:text-2xl font-bold text-center mb-5 md:mb-8">
            Popular Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {tools.map((tool, index) => (
              <motion.div
                key={tool.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index + 0.5 }}
              >
                <Link href={tool.href}>
                  <div className="bg-surface-container/60 border border-white/[0.08] rounded-2xl p-4 md:p-5 flex flex-col h-full hover:-translate-y-0.5 hover:border-primary/20 transition-all duration-200 group">
                    <div className="flex items-start gap-3 mb-3 md:mb-4">
                      <div
                        className={`w-10 h-10 md:w-12 md:h-12 rounded-xl bg-gradient-to-br ${tool.gradient} flex items-center justify-center shrink-0`}
                      >
                        <span className="material-symbols-outlined text-white text-[18px] md:text-[22px]">
                          {tool.icon}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm md:text-base mb-0.5 md:mb-1">
                          {tool.name}
                        </h3>
                        <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                    <div className="mt-auto w-full bg-white/5 border border-white/10 rounded-lg py-2 md:py-2.5 px-4 text-sm font-semibold flex items-center justify-center gap-2 group-hover:bg-primary/10 group-hover:border-primary/30 group-hover:text-primary transition-all">
                      Open Tool
                      <span className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform">
                        arrow_forward
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Upgrade CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="w-full max-w-4xl"
        >
          <div className="relative">
            <div className="absolute inset-[-1px] rounded-[17px] bg-gradient-to-r from-violet-600 to-blue-600 opacity-50" />
            <div className="relative bg-surface-container/90 rounded-2xl p-4 md:p-6 flex flex-col md:flex-row items-center justify-between gap-3 md:gap-4">
              <div className="flex items-center gap-3 md:gap-4 text-center md:text-left">
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-violet-500/20 flex items-center justify-center shrink-0 hidden sm:flex">
                  <span className="material-symbols-outlined text-violet-400 text-[16px] md:text-[18px]">
                    bolt
                  </span>
                </div>
                <p className="text-sm md:text-base text-gray-200">
                  Need more power? Upgrade for unlimited usage and premium tools.
                </p>
              </div>
              <Link
                href={status === "authenticated" ? "/billing" : "/pricing"}
                className="bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold py-2.5 px-6 rounded-lg text-sm shrink-0 flex items-center gap-2 shadow-lg shadow-violet-500/20 hover:opacity-90 transition-opacity w-full md:w-auto justify-center"
              >
                {status === "authenticated" ? "Upgrade Now" : "View Pricing"}
                <span className="material-symbols-outlined text-[16px]">
                  chevron_right
                </span>
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.main>

      {/* Footer */}
      <footer className="w-full py-6 md:py-8 mt-auto z-10 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-[13px]">auto_awesome</span>
            </div>
            <span className="text-sm font-bold text-white">LazyWizard</span>
            <span className="text-xs text-gray-600 ml-1">© {new Date().getFullYear()}</span>
          </div>
          <nav className="flex items-center gap-5 text-xs text-gray-500">
            <Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link>
            <div className="w-[1px] h-3 bg-gray-700/50" />
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <div className="w-[1px] h-3 bg-gray-700/50" />
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            <div className="w-[1px] h-3 bg-gray-700/50" />
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
