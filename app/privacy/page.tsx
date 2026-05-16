"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "../components/Logo";

const sections = [
  {
    id: "data-collection",
    icon: "database",
    color: "primary",
    heading: "Data Collection",
    body: "We collect only the data essential to deliver requested outputs: prompt inputs, tool configuration, and standard request headers (IP address, user-agent, timestamps for security). We do not sell, share, or repurpose your prompts for model training. Uploaded files are processed in memory and discarded immediately after your result is returned — never retained.",
  },
  {
    id: "usage-tracking",
    icon: "monitoring",
    color: "secondary",
    heading: "Usage Tracking",
    body: "We log which tools you use and how many requests you make per day. This data is used exclusively to enforce daily limits and display your usage history inside the app. Usage data is tied to your account or guest session ID — never to a third-party advertising profile. Aggregate, anonymised usage statistics may be used to improve service reliability.",
  },
  {
    id: "cookies",
    icon: "cookie",
    color: "primary",
    heading: "Cookies & Local State",
    body: "We use a signed HttpOnly session cookie for authentication (expires after 30 days of inactivity or on logout), localStorage for guest session IDs and UI preferences, and nothing else. We do not use third-party tracking cookies, advertising cookies, or tracking pixels of any kind.",
  },
  {
    id: "third-parties",
    icon: "cloud",
    color: "secondary",
    heading: "Third-Party Services",
    body: "AI Vault integrates with OpenAI (AI chat and image generation), Stripe (payment processing — we never store full card numbers), and yt-dlp for accessing public media on your behalf. Each provider has their own privacy policy that governs how they handle data transmitted to them. We recommend reviewing OpenAI's and Stripe's policies for full details.",
  },
  {
    id: "your-rights",
    icon: "admin_panel_settings",
    color: "primary",
    heading: "Your Rights",
    body: "You may access, correct, export, or delete your personal data at any time from the Settings page. Deletion removes all stored activity, usage history, and account metadata within 30 days. To exercise any right or ask a question, email support@aivault.app — we respond within 5 business days.",
  },
  {
    id: "security",
    icon: "shield_lock",
    color: "secondary",
    heading: "Security",
    body: "All data in transit is encrypted via HTTPS/TLS. Passwords are hashed with bcrypt (work factor 12). Sessions use signed server-side tokens. Despite these measures, no system is completely secure — we recommend a unique, strong password for your AI Vault account.",
  },
];

export default function PrivacyPage() {
  const [active, setActive] = useState(sections[0].id);

  return (
    <div className="min-h-screen bg-[#0b0f19] text-white flex flex-col">
      {/* Atmospheric glows */}
      <div className="fixed top-[-20%] left-[-10%] w-[70vw] h-[70vw] rounded-full bg-[radial-gradient(circle,rgba(110,56,255,0.04)_0%,transparent_70%)] pointer-events-none z-0" />
      <div className="fixed bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-[radial-gradient(circle,rgba(66,133,244,0.03)_0%,transparent_70%)] pointer-events-none z-0" />

      {/* Header */}
      <header className="sticky top-0 w-full z-50 bg-[#0b0f19]/80 backdrop-blur-xl border-b border-white/[0.06] transition-all">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-gray-400 hover:text-violet-400 transition-colors group">
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-violet-500/50 group-hover:bg-violet-500/5 transition-all">
              <span className="material-symbols-outlined text-lg group-hover:-translate-x-0.5 transition-transform">arrow_back</span>
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest hidden sm:block">Back</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-violet-400 text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>shield_lock</span>
            <Link href="/" className="flex items-center gap-1.5">
              <Logo className="w-6 h-6" />
              <span className="font-bold text-lg tracking-tight text-white">AIVault</span>
            </Link>
          </div>
          <div className="w-20 hidden sm:block" />
        </div>
      </header>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 md:px-6 py-10 md:py-16 flex flex-col md:flex-row gap-10">

        {/* Sticky TOC sidebar */}
        <aside className="w-full md:w-64 shrink-0 hidden md:block">
          <div className="sticky top-28 flex flex-col gap-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-1 tracking-tight">Privacy</h1>
              <p className="text-sm text-violet-400 font-medium">Last updated: May 2026</p>
            </div>
            <nav className="flex flex-col gap-0.5 border-l border-white/[0.08] pl-4">
              {sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={() => setActive(s.id)}
                  className={`py-2 text-sm transition-colors duration-200 relative group ${
                    active === s.id
                      ? "text-violet-400 font-semibold border-l-2 border-violet-400 -ml-[17px] pl-4"
                      : "text-gray-500 hover:text-white"
                  }`}
                >
                  {s.heading}
                </a>
              ))}
            </nav>
            <Link href="/contact" className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 text-sm font-semibold hover:bg-violet-500/20 transition-colors">
              <span className="material-symbols-outlined text-[16px]">help</span>
              Privacy questions?
            </Link>
          </div>
        </aside>

        {/* Mobile header */}
        <div className="md:hidden mb-6">
          <h1 className="text-3xl font-extrabold text-white mb-1">Privacy Policy</h1>
          <p className="text-sm text-violet-400">Last updated: May 2026</p>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5">
          {sections.map((s, i) => (
            <motion.section
              key={s.id}
              id={s.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              onViewportEnter={() => setActive(s.id)}
              className={`bg-[rgba(20,26,40,0.7)] border rounded-2xl p-7 relative overflow-hidden group scroll-mt-28 transition-colors duration-500 ${
                s.color === "primary"
                  ? "border-white/[0.08] hover:border-violet-500/30"
                  : "border-white/[0.08] hover:border-blue-500/30"
              }`}
            >
              {/* Hover inner glow */}
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none ${
                s.color === "primary"
                  ? "bg-gradient-to-br from-violet-500/5 to-transparent"
                  : "bg-gradient-to-br from-blue-500/5 to-transparent"
              }`} />
              <div className="flex items-start gap-5 relative z-10">
                <div className={`w-11 h-11 shrink-0 rounded-xl border flex items-center justify-center transition-shadow ${
                  s.color === "primary"
                    ? "bg-white/[0.04] border-white/10 text-violet-400 group-hover:shadow-[0_0_20px_rgba(139,92,246,0.15)]"
                    : "bg-white/[0.04] border-white/10 text-blue-400 group-hover:shadow-[0_0_20px_rgba(59,130,246,0.15)]"
                }`}>
                  <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-white mb-3">{s.heading}</h2>
                  <p className="text-gray-400 text-sm leading-relaxed">{s.body}</p>
                </div>
              </div>
            </motion.section>
          ))}

          <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between">
            <span className="text-xs text-gray-600 uppercase tracking-wider">Need assistance?</span>
            <Link href="/contact" className="px-5 py-2 rounded-full bg-violet-500 text-white text-xs font-bold hover:bg-violet-400 hover:shadow-[0_0_15px_rgba(139,92,246,0.4)] transition-all">
              Contact Support
            </Link>
          </div>
        </div>
      </main>

      <footer className="w-full py-5 z-10 border-t border-white/[0.05] mt-auto">
        <div className="flex items-center justify-center gap-5 text-xs text-gray-600">
          <Link href="/privacy" className="text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
          <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
        </div>
      </footer>
    </div>
  );
}
