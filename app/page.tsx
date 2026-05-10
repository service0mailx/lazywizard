"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Menu, X } from "lucide-react";
import { Logo } from "./components/Logo";

const tools = [
  {
    id: "chat",
    name: "AI Chat",
    description: "Conversational models for coding, writing, and brainstorming.",
    icon: "forum",
    href: "/chat",
    badge: "GPT-4o",
    gradient: "from-violet-500 to-indigo-600",
  },
  {
    id: "image",
    name: "Image Generator",
    description: "Create stunning visuals from text prompts using diffusion models.",
    icon: "image",
    href: "/image",
    badge: "DALL-E",
    gradient: "from-pink-500 to-rose-600",
  },
  {
    id: "transcript",
    name: "Media Transcript",
    description: "Extract transcripts from YouTube, Facebook, or direct media links.",
    icon: "graphic_eq",
    href: "/transcript",
    badge: "Whisper",
    gradient: "from-amber-500 to-orange-600",
  },
  {
    id: "downloader",
    name: "Social Downloader",
    description: "Fetch video, MP3, or images from major social platforms.",
    icon: "download",
    href: "/downloader",
    badge: "yt-dlp",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    id: "spotify",
    name: "Spotify Downloader",
    description: "Fetch playlists and download matching tracks from YouTube Music.",
    icon: "music_note",
    href: "/spotify",
    badge: "Playlists",
    gradient: "from-cyan-500 to-blue-600",
  },
];

const toolOptions = [
  { value: "", label: "Select Tool" },
  { value: "chat", label: "AI Chat" },
  { value: "image", label: "Image Generator" },
  { value: "transcript", label: "Media Transcript" },
  { value: "downloader", label: "Social Downloader" },
  { value: "spotify", label: "Spotify Downloader" },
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

  const isAuthenticated = status === "authenticated";
  const isGuest = status === "unauthenticated";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: "Tools", href: "/chat" },
    { label: "Pricing", href: "/pricing" },
    ...(isAuthenticated ? [{ label: "Dashboard", href: "/dashboard" }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#0b0f19] text-white flex flex-col relative overflow-hidden">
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
              className="absolute right-0 top-0 bottom-0 w-64 bg-[#111827]/95 backdrop-blur-xl border-l border-white/10 p-6 flex flex-col"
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

              {usage && isGuest && (
                <div className="mt-auto pt-4 border-t border-white/10">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 bg-white/5 text-sm text-gray-300">
                    <span className="material-symbols-outlined text-blue-400 text-[18px]">data_usage</span>
                    <span>
                      Free uses left:{" "}
                      <span className="text-blue-400 font-semibold">
                        {usage.remaining}/{usage.limit}
                      </span>
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="w-full px-4 md:px-6 py-4 flex items-center justify-between z-10 border-b border-white/5 bg-[#0b0f19]/80 backdrop-blur-md sticky top-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
            <Logo className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">AI Vault</span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
          <Link href="/chat" className="hover:text-white transition-colors">Tools</Link>
          <Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link>
          {isAuthenticated && (
            <Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {usage && isGuest && (
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 text-sm text-gray-300">
              <span className="material-symbols-outlined text-blue-400 text-[18px]">data_usage</span>
              <span>
                Free uses left today:{" "}
                <span className="text-blue-400 font-semibold">
                  {usage.remaining}/{usage.limit}
                </span>
              </span>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-3">
              <Link
                href="/dashboard"
                className="px-5 py-2 text-sm font-medium text-white hover:bg-white/10 rounded-lg transition-colors border border-white/10"
              >
                Dashboard
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-violet-500 to-blue-500 rounded-lg shadow-lg shadow-violet-500/20 hover:opacity-90 transition-opacity"
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-3">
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
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex flex-col items-center justify-center px-4 pt-20 pb-16 w-full max-w-7xl mx-auto z-10">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mb-12">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight mb-6"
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
            className="text-lg md:text-xl text-gray-400 mb-4"
          >
            Download, convert, summarize, extract and create content faster.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center justify-center gap-2 text-sm text-gray-300"
          >
            <span className="material-symbols-outlined text-violet-400 text-[18px]">star</span>
            <span>
              Try{" "}
              <span className="text-violet-400 font-semibold">3 tools free</span> today. No
              signup required.
            </span>
          </motion.div>
        </div>

        {/* Main Input Area */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="w-full max-w-4xl mb-8"
        >
          <div className="relative">
            <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-violet-500 to-blue-500 opacity-80" />
            <div className="relative flex flex-col md:flex-row items-center bg-[#111827]/90 backdrop-blur-xl rounded-2xl p-2 gap-2">
              <div className="flex-grow flex items-center px-4 w-full h-14">
                <span className="material-symbols-outlined text-gray-400 mr-3 shrink-0 text-[20px]">
                  link
                </span>
                <input
                  className="w-full bg-transparent border-none text-white placeholder-gray-500 text-base focus:ring-0 px-0 h-full outline-none"
                  placeholder="Paste a link, text, or ask anything..."
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleStart()}
                />
              </div>
              <div className="w-full md:w-[1px] h-[1px] md:h-8 bg-gray-700/50 my-2 md:my-0" />
              <div className="flex items-center w-full md:w-auto px-2 justify-between md:justify-start gap-4 h-14">
                <div className="relative flex-grow md:flex-grow-0 md:w-40 px-2 cursor-pointer group">
                  <select
                    className="w-full appearance-none bg-transparent border-none text-gray-300 text-sm font-medium focus:ring-0 cursor-pointer pr-8 z-10 relative outline-none"
                    value={selectedTool}
                    onChange={(e) => setSelectedTool(e.target.value)}
                  >
                    {toolOptions.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-gray-800 text-white"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-white transition-colors text-[18px]">
                    expand_more
                  </span>
                </div>
                <button
                  onClick={handleStart}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold py-3 px-8 rounded-xl w-full md:w-auto shrink-0 shadow-lg shadow-blue-500/20 hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                  Start
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Features Row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm text-gray-400 mb-20 max-w-4xl mx-auto"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-blue-400 text-[18px]">shield</span>
            <span>Fast & Secure</span>
          </div>
          <div className="w-[1px] h-5 bg-gray-700/50 hidden md:block" />
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-gray-400 text-[18px]">person</span>
            <span>No Signup Required</span>
          </div>
          <div className="w-[1px] h-5 bg-gray-700/50 hidden md:block" />
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-blue-400 text-[18px]">devices</span>
            <span>Works on All Devices</span>
          </div>
          <div className="w-[1px] h-5 bg-gray-700/50 hidden md:block" />
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-gray-400 text-[18px]">lock</span>
            <span>Private</span>
          </div>
        </motion.div>

        {/* Popular Tools Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="w-full max-w-5xl mb-16"
        >
          <h2 className="text-2xl font-bold text-center mb-8">Popular Tools</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {tools.map((tool, index) => (
              <motion.div
                key={tool.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index + 0.5 }}
              >
                <Link href={tool.href}>
                  <div className="bg-[rgba(20,26,40,0.8)] border border-white/[0.08] rounded-2xl p-5 flex flex-col h-full hover:-translate-y-0.5 hover:border-white/15 transition-all duration-200">
                    <div className="flex items-start gap-4 mb-4">
                      <div
                        className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tool.gradient} flex items-center justify-center shrink-0`}
                      >
                        <span className="material-symbols-outlined text-white text-[22px]">
                          {tool.icon}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-base mb-1">{tool.name}</h3>
                        <p className="text-xs text-gray-400 leading-relaxed">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                    <div className="mt-auto w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-sm font-medium flex items-center justify-center gap-2 group hover:bg-white/10 transition-colors">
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

        {/* Upgrade CTA Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="w-full max-w-4xl"
        >
          <div className="relative">
            <div className="absolute inset-[-1px] rounded-[17px] bg-gradient-to-r from-violet-600 to-blue-600 opacity-50" />
            <div className="relative bg-[#111827]/90 rounded-2xl p-4 md:p-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4 text-center md:text-left">
                <div className="w-10 h-10 rounded-full bg-violet-500/20 flex items-center justify-center shrink-0 hidden sm:flex">
                  <span className="material-symbols-outlined text-violet-400 text-[18px]">bolt</span>
                </div>
                <p className="text-sm md:text-base text-gray-200">
                  Need more power? Upgrade for unlimited usage and premium tools.
                </p>
              </div>
              <Link
                href="/pricing"
                className="bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold py-2.5 px-6 rounded-lg text-sm shrink-0 flex items-center gap-2 shadow-lg shadow-violet-500/20 hover:opacity-90 transition-opacity w-full md:w-auto justify-center"
              >
                View Pricing
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="w-full py-8 mt-auto z-10 border-t border-white/5">
        <div className="flex items-center justify-center gap-6 text-sm text-gray-400">
          <Link href="#" className="hover:text-white transition-colors">
            Privacy
          </Link>
          <div className="w-[1px] h-3 bg-gray-700/50" />
          <Link href="#" className="hover:text-white transition-colors">
            Terms
          </Link>
          <div className="w-[1px] h-3 bg-gray-700/50" />
          <Link href="#" className="hover:text-white transition-colors">
            Contact
          </Link>
        </div>
      </footer>
    </div>
  );
}
