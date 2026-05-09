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
        className="fixed top-3 left-3 z-[60] md:hidden p-2.5 rounded-xl glass-panel-strong text-primary shadow-lg shadow-primary/10 active:scale-95 transition-all duration-200 hover:shadow-primary/20"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle menu"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-md md:hidden"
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
            className={`fixed inset-y-0 left-0 z-50 w-[280px] glass-panel-strong border-r border-white/[0.08] flex flex-col ${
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
                className="w-full py-3 px-4 rounded-xl btn btn-primary text-sm"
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
                    className={`group flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 ${
                      isActive(item.href)
                        ? "bg-primary/10 text-primary font-semibold shadow-[0_0_12px_rgba(167,139,250,0.1)]"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className={`material-symbols-outlined transition-colors ${
                      isActive(item.href) ? "text-primary" : "text-on-surface-variant group-hover:text-on-surface"
                    }`}>
                      {item.icon}
                    </span>
                    <span className="text-sm tracking-wide">{item.label}</span>
                    {isActive(item.href) && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_6px_rgba(167,139,250,0.6)]" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-auto border-t border-white/[0.06] pt-4 px-4 pb-6">
              <ul className="flex flex-col gap-1">
                <li>
                  <a
                    className="flex items-center gap-3 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-white/[0.04] rounded-xl transition-all duration-200 text-sm"
                    href="#"
                  >
                    <span className="material-symbols-outlined text-[18px]">help</span>
                    <span>Docs</span>
                  </a>
                </li>
                <li>
                  <a
                    className="flex items-center gap-3 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-white/[0.04] rounded-xl transition-all duration-200 text-sm"
                    href="#"
                  >
                    <span className="material-symbols-outlined text-[18px]">contact_support</span>
                    <span>Support</span>
                  </a>
                </li>
              </ul>

              {onNewChat && (
                <button
                  onClick={() => {
                    clearMessages();
                    setIsOpen(false);
                  }}
                  className="mt-4 w-full flex items-center gap-2 px-4 py-2 text-destructive/80 hover:text-destructive hover:bg-destructive/10 rounded-xl transition-colors text-sm font-medium"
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
        <header className="fixed top-0 left-0 w-full z-30 flex items-center justify-between px-4 py-3 glass-panel-strong border-b border-white/[0.06] shadow-lg shadow-black/20 md:pl-[280px]">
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
