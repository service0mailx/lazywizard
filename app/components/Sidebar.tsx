"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import { useChatStore } from "../hooks/useChat";

interface SidebarProps {
  onNewChat?: () => void;
}

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard", href: "/" },
  { id: "downloader", label: "Social Downloader", icon: "download", href: "/downloader" },
  { id: "transcript", label: "YT Transcript", icon: "description", href: "/transcript" },
  { id: "chat", label: "AI Chat", icon: "forum", href: "/chat" },
];

export function Sidebar({ onNewChat }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { clearMessages } = useChatStore();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden p-2 rounded-lg bg-surface-container border border-white/10 text-on-surface"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      <AnimatePresence>
        {(isOpen || typeof window !== "undefined") && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`fixed inset-y-0 left-0 z-40 w-[280px] glass-panel border-r border-white/10 flex flex-col ${
              isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
            } transition-transform md:static md:translate-x-0`}
          >
            <div className="flex items-center gap-2 p-6">
              <span className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-primary tracking-tight">
                AI Utility
              </span>
            </div>

            <div className="mb-8 px-6">
              <p className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider mb-1">
                Mode
              </p>
              <p className="text-base text-secondary">Power User Mode</p>
            </div>

            <div className="px-6 mb-8">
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

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
