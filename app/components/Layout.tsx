"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Plus, Trash2 } from "lucide-react";
import { Logo } from "./Logo";
import { useChatStore } from "../hooks/useChat";
import { useSessionStore } from "../hooks/useSessionStore";
import { useSessionCleanup } from "../hooks/useSessionCleanup";

interface LayoutProps {
  children: React.ReactNode;
  onNewChat?: () => void;
  title?: string;
}

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard", href: "/" },
  { id: "downloader", label: "Social Downloader", icon: "download", href: "/downloader" },
  { id: "transcript", label: "Media Transcript", icon: "graphic_eq", href: "/transcript" },
  { id: "spotify", label: "Spotify Downloader", icon: "music_note", href: "/spotify" },
  { id: "chat", label: "AI Chat", icon: "forum", href: "/chat" },
  { id: "image", label: "Image Generator", icon: "image", href: "/image" },
  { id: "settings", label: "Settings", icon: "settings", href: "/settings" },
];

export function Layout({ children, onNewChat, title }: LayoutProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { clearMessages } = useChatStore();
  const { siteName } = useSessionStore();
  useSessionCleanup();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Mobile hamburger — clearly visible, slightly transparent, on ALL pages */}
      <button
        className="fixed top-3 left-3 z-[60] md:hidden p-2.5 rounded-xl bg-surface/80 backdrop-blur-xl border border-white/15 text-primary shadow-lg shadow-primary/10 active:scale-95 transition-transform duration-200"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle menu"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <AnimatePresence>
        {(isOpen || typeof window !== "undefined") && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`fixed inset-y-0 left-0 z-50 w-[280px] glass-panel border-r border-white/10 flex flex-col ${
              isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
            } transition-transform md:static md:translate-x-0`}
          >
            <div className="flex items-center gap-3 p-6">
              <Link href="/" className="cursor-pointer" aria-label="Go to dashboard">
                <Logo className="w-8 h-8" />
              </Link>
              <span className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-primary tracking-tight">
                {siteName}
              </span>
            </div>

            <div className="mb-6 px-6">
              <p className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider mb-1">
                Mode
              </p>
              <p className="text-base text-secondary">Power User Mode</p>
            </div>

            <div className="px-6 mb-6">
              <button
                onClick={() => {
                  onNewChat?.();
                  clearMessages();
                  setIsOpen(false);
                }}
                className="w-full py-3 px-4 rounded-lg bg-primary text-on-primary font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <Plus className="h-4 w-4" />
                New Prompt
              </button>
            </div>

            <ul className="flex flex-col gap-1 px-4 flex-grow">
              {navItems.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center gap-4 px-4 py-2.5 rounded-xl border-l-4 transition-all duration-300 ${
                      isActive(item.href)
                        ? "bg-primary-container/20 text-primary font-bold border-primary"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary border-transparent"
                    }`}
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    <span className="text-base">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-auto border-t border-white/10 pt-4 px-4 pb-6">
              <ul className="flex flex-col gap-1">
                <li>
                  <a
                    className="flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 rounded-xl transition-all duration-300"
                    href="#"
                  >
                    <span className="material-symbols-outlined">help</span>
                    <span className="text-base">Docs</span>
                  </a>
                </li>
                <li>
                  <a
                    className="flex items-center gap-4 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 rounded-xl transition-all duration-300"
                    href="#"
                  >
                    <span className="material-symbols-outlined">contact_support</span>
                    <span className="text-base">Support</span>
                  </a>
                </li>
              </ul>

              {onNewChat && (
                <button
                  onClick={() => {
                    clearMessages();
                    setIsOpen(false);
                  }}
                  className="mt-4 w-full flex items-center gap-2 px-4 py-2 text-destructive hover:bg-destructive/10 rounded-xl transition-colors text-sm"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear all chats
                </button>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header — always visible, with mobile hamburger space */}
        <header className="fixed top-0 left-0 w-full z-30 flex items-center justify-between px-4 py-3 bg-surface/80 backdrop-blur-lg border-b border-white/10 shadow-lg shadow-primary/5 md:pl-[280px]">
          <div className="flex items-center gap-3 ml-12 md:ml-0">
            <Link href="/" className="flex items-center gap-2 md:hidden cursor-pointer" aria-label="Go to dashboard">
              <Logo className="w-6 h-6" />
              <span className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold tracking-tight text-primary">
                {siteName}
              </span>
            </Link>
            {title && (
              <span className="hidden md:block font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface truncate">
                {title}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/settings"
              className={`p-2 rounded-full transition-colors ${
                pathname === "/settings"
                  ? "text-primary bg-primary/10"
                  : "text-on-surface-variant hover:bg-white/5"
              }`}
            >
              <span className="material-symbols-outlined">settings</span>
            </Link>
            <div className="w-9 h-9 rounded-full bg-surface-container-high border border-white/10 overflow-hidden cursor-pointer flex items-center justify-center">
              <span className="material-symbols-outlined text-on-surface-variant">person</span>
            </div>
          </div>
        </header>

        {/* Page content with top padding for header */}
        <div className="pt-[60px] md:pl-64 min-h-screen">
          {children}
        </div>
      </div>
    </div>
  );
}
