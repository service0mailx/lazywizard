"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "../components/Logo";

type Subject = "general" | "tool-request" | "bug" | "billing" | "other";

const SUBJECTS: { value: Subject; label: string; icon: string; color: string }[] = [
  { value: "general", label: "General", icon: "chat", color: "text-violet-400" },
  { value: "tool-request", label: "Request a Tool", icon: "add_circle", color: "text-blue-400" },
  { value: "bug", label: "Bug Report", icon: "bug_report", color: "text-red-400" },
  { value: "billing", label: "Billing", icon: "credit_card", color: "text-green-400" },
  { value: "other", label: "Other", icon: "more_horiz", color: "text-gray-400" },
];

const TOOL_IDEAS = [
  "AI Summarizer", "PDF Chat", "Background Remover",
  "AI Translator", "Voice Cloner", "Code Explainer",
  "Video to Clips", "Text to Speech",
];

export default function ContactPage() {
  const [subject, setSubject] = useState<Subject>("general");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [toolIdea, setToolIdea] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !message.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, email,
          subject: SUBJECTS.find((s) => s.value === subject)?.label,
          message: subject === "tool-request" && toolIdea ? `Tool idea: ${toolIdea}\n\n${message}` : message,
        }),
      });
      if (res.ok) setSent(true);
      else setError((await res.json().catch(() => ({}))).error || "Failed to send. Please try again.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-white flex flex-col">
      <div className="fixed top-[-15%] left-[20%] w-[60vw] h-[60vw] rounded-full bg-[radial-gradient(circle,rgba(110,56,255,0.06)_0%,transparent_70%)] pointer-events-none z-0" />

      {/* Header */}
      <header className="sticky top-0 w-full z-50 bg-[#0b0f19]/80 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-gray-400 hover:text-violet-400 transition-colors group">
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-violet-500/50 transition-all">
              <span className="material-symbols-outlined text-lg group-hover:-translate-x-0.5 transition-transform">arrow_back</span>
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest hidden sm:block">Back</span>
          </Link>
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <Logo className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight">LazyWizard</span>
          </Link>
          <div className="w-20 hidden sm:block" />
        </div>
      </header>

      <main className="relative z-10 w-full max-w-5xl mx-auto px-4 md:px-6 py-10 md:py-16">
        {/* Page header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] mb-4">
            <span className="w-2 h-2 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(139,92,246,0.8)]" />
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Support</span>
          </div>
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-4xl md:text-5xl font-extrabold mb-3">
            Get in{" "}
            <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">Touch</span>
          </h1>
          <p className="text-gray-400 max-w-md mx-auto">
            Have a question, bug to report, or a tool you'd love to see? We read every message.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar */}
          <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="flex flex-col gap-4">
            {/* Request a tool card */}
            <div className="bg-[rgba(20,26,40,0.8)] border border-white/[0.08] rounded-2xl p-6 relative overflow-hidden group hover:border-violet-500/30 transition-colors duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              <div className="relative z-10">
                <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-violet-400 text-[20px]">add_circle</span>
                </div>
                <h3 className="font-bold text-white mb-2">Request a Tool</h3>
                <p className="text-sm text-gray-400 mb-4">Want something added to LazyWizard? Tell us what you need.</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {TOOL_IDEAS.map((idea) => (
                    <button
                      key={idea}
                      onClick={() => { setSubject("tool-request"); setToolIdea(idea); }}
                      className="text-left text-xs px-2.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-gray-400 hover:bg-white/[0.07] hover:text-white hover:border-violet-500/30 transition-all flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-violet-400 text-[12px]">add</span>
                      {idea}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick links */}
            <div className="bg-[rgba(20,26,40,0.8)] border border-white/[0.08] rounded-2xl p-5">
              <h3 className="font-semibold text-white mb-3 text-sm">Quick Links</h3>
              <div className="space-y-2">
                {[
                  { icon: "credit_card", label: "Billing & Plans", href: "/billing" },
                  { icon: "settings", label: "Account Settings", href: "/settings" },
                  { icon: "shield_lock", label: "Privacy Policy", href: "/privacy" },
                  { icon: "balance", label: "Terms of Service", href: "/terms" },
                ].map((item) => (
                  <Link key={item.label} href={item.href} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.02] border border-transparent hover:border-white/[0.08] hover:bg-white/[0.05] transition-all text-sm text-gray-400 hover:text-white">
                    <span className="material-symbols-outlined text-[16px] text-violet-400">{item.icon}</span>
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Form */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }} className="lg:col-span-2">
            <div className="bg-[rgba(20,26,40,0.8)] border border-white/[0.08] rounded-2xl p-6 md:p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/5 rounded-full blur-[80px] pointer-events-none" />

              {sent ? (
                <div className="relative z-10 flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-green-400 text-3xl">check_circle</span>
                  </div>
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white mb-2">Message Sent!</h3>
                  <p className="text-gray-400 text-sm mb-6 max-w-xs">Thanks for reaching out. We'll get back to you as soon as possible.</p>
                  <button onClick={() => { setSent(false); setMessage(""); setName(""); setEmail(""); setToolIdea(""); }} className="text-sm text-violet-400 hover:underline">
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="relative z-10 space-y-5">
                  {/* Subject chips */}
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2.5 block">Subject</label>
                    <div className="flex flex-wrap gap-2">
                      {SUBJECTS.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => setSubject(s.value)}
                          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium border transition-all ${
                            subject === s.value
                              ? "bg-violet-500/15 border-violet-500/40 text-violet-300"
                              : "bg-white/[0.03] border-white/[0.08] text-gray-400 hover:border-white/15 hover:text-white"
                          }`}
                        >
                          <span className={`material-symbols-outlined text-[15px] ${subject === s.value ? "text-violet-400" : s.color}`}>{s.icon}</span>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tool idea — only for tool-request */}
                  {subject === "tool-request" && (
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Tool Name / Idea</label>
                      <input
                        type="text"
                        value={toolIdea}
                        onChange={(e) => setToolIdea(e.target.value)}
                        placeholder="e.g. AI Summarizer, PDF Chat..."
                        className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/30 transition-all"
                      />
                    </div>
                  )}

                  {/* Name + Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Name <span className="text-gray-700 normal-case">(optional)</span></label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-violet-500/50 transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Email <span className="text-red-500">*</span></label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-violet-500/50 transition-all"
                      />
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Message <span className="text-red-500">*</span></label>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        subject === "tool-request"
                          ? "Describe what the tool should do and why it would be useful..."
                          : subject === "bug"
                            ? "Describe the bug, which tool was affected, and how to reproduce it..."
                            : "Type your message here..."
                      }
                      required
                      rows={5}
                      className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder:text-gray-600 focus:outline-none focus:border-violet-500/50 transition-all resize-none"
                    />
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                      <span className="material-symbols-outlined text-[18px]">error</span>
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={sending || !email.trim() || !message.trim()}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 disabled:opacity-50 shadow-lg shadow-violet-500/20"
                  >
                    {sending ? (
                      <>
                        <span className="material-symbols-outlined animate-spin">progress_activity</span>
                        Sending…
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined">send</span>
                        Send Message
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      </main>

      <footer className="w-full py-6 md:py-8 border-t border-white/[0.05] mt-auto">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-[13px]">auto_awesome</span>
            </div>
            <span className="text-sm font-bold text-white">LazyWizard</span>
            <span className="text-xs text-on-surface-variant/40 ml-1">© {new Date().getFullYear()}</span>
          </div>
          <nav className="flex items-center gap-5 text-xs text-on-surface-variant/50">
            <Link href="/pricing" className="hover:text-on-surface transition-colors">Pricing</Link>
            <div className="w-px h-3 bg-white/10" />
            <Link href="/privacy" className="hover:text-on-surface transition-colors">Privacy</Link>
            <div className="w-px h-3 bg-white/10" />
            <Link href="/terms" className="hover:text-on-surface transition-colors">Terms</Link>
            <div className="w-px h-3 bg-white/10" />
            <Link href="/contact" className="hover:text-on-surface transition-colors">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
