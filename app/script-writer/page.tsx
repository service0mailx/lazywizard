"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

const PLATFORMS = [
  { id: "YouTube", label: "YouTube", icon: "smart_display" },
  { id: "TikTok", label: "TikTok", icon: "music_video" },
  { id: "Instagram Reel", label: "Instagram Reel", icon: "photo_camera" },
  { id: "Podcast", label: "Podcast", icon: "podcasts" },
  { id: "Shorts", label: "Shorts", icon: "vertical_distribute" },
  { id: "Other", label: "Other", icon: "category" },
];

const DURATIONS = ["30s", "1 min", "3 min", "5 min", "10 min", "15 min"];

const TONES = ["Educational", "Entertaining", "Professional", "Casual", "Inspirational", "Comedic"];

export default function ScriptWriterPage() {
  const [platform, setPlatform] = useState("YouTube");
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState("5 min");
  const [tone, setTone] = useState("Educational");
  const [audience, setAudience] = useState("");
  const [script, setScript] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const [estimatedMinutes, setEstimatedMinutes] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const { addActivity } = useActivityStore();
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  const handleWriteScript = async () => {
    if (!topic.trim()) return;
    const allowed = await checkUsage("script-writer");
    if (!allowed) return;

    setLoading(true);
    setError("");
    setScript("");
    setWordCount(0);
    setEstimatedMinutes(0);

    try {
      const res = await fetch("/api/script-writer", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({ topic: topic.trim(), platform, duration, tone, audience: audience.trim() }),
      });

      if (res.status === 429) {
        setShowModal(true);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Request failed: ${res.status}`);
        return;
      }

      setScript(data.script || "");
      setWordCount(data.wordCount || 0);
      setEstimatedMinutes(data.estimatedMinutes || 0);
      addActivity({ type: "script-writer", label: "Script: " + topic.trim().slice(0, 50), tag: platform });
    } catch (e: any) {
      setError(e.message || "Failed to generate script. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(script);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!script) return;
    const blob = new Blob([script], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `script-${topic.trim().slice(0, 30).replace(/\s+/g, "-").toLowerCase() || "output"}.txt`;
    a.click();
  };

  return (
    <Layout title="Video Script Writer">
      <div className="min-h-[calc(100dvh-60px)] lg:min-h-[calc(100dvh-72px)] px-4 md:px-6 py-6 md:py-8 max-w-7xl mx-auto">

        {/* Page Header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-violet-400 text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>edit_note</span>
            </div>
            <div>
              <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface">Video Script Writer</h1>
              <p className="text-xs text-on-surface-variant">Generate production-ready video scripts in seconds</p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Left — Form Panel */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 }}
            className="lg:col-span-5 flex flex-col gap-5"
          >

            {/* Platform selector */}
            <div className="glass-panel rounded-2xl p-5 backdrop-blur-xl">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">Platform</label>
              <div className="grid grid-cols-3 gap-2">
                {PLATFORMS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPlatform(p.id)}
                    className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-semibold transition-all ${
                      platform === p.id
                        ? "bg-violet-500/10 border-violet-500/30 text-violet-400"
                        : "bg-white/[0.02] border-white/[0.07] text-on-surface-variant hover:bg-white/[0.05] hover:border-white/[0.12]"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[20px] ${platform === p.id ? "text-violet-400" : ""}`}
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      {p.icon}
                    </span>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic input */}
            <div className="glass-panel rounded-2xl p-5 backdrop-blur-xl">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">
                Topic <span className="text-red-500 normal-case font-normal">*</span>
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. 10 Tips for Better Sleep"
                className="w-full bg-surface-container-low/70 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:border-violet-500/50 focus:shadow-[0_0_15px_rgba(124,58,237,0.12)] transition-all"
              />
            </div>

            {/* Duration selector */}
            <div className="glass-panel rounded-2xl p-5 backdrop-blur-xl">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">Target Duration</label>
              <div className="grid grid-cols-3 gap-1.5">
                {DURATIONS.map((d) => (
                  <button
                    key={d}
                    onClick={() => setDuration(d)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                      duration === d
                        ? "bg-violet-500/15 border-violet-500/40 text-violet-400"
                        : "bg-white/[0.02] border-white/[0.07] text-on-surface-variant hover:bg-white/[0.05]"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Tone selector */}
            <div className="glass-panel rounded-2xl p-5 backdrop-blur-xl">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">Tone</label>
              <div className="grid grid-cols-3 gap-1.5">
                {TONES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTone(t)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                      tone === t
                        ? "bg-violet-500/15 border-violet-500/40 text-violet-400"
                        : "bg-white/[0.02] border-white/[0.07] text-on-surface-variant hover:bg-white/[0.05]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Audience input */}
            <div className="glass-panel rounded-2xl p-5 backdrop-blur-xl">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">
                Target Audience <span className="text-on-surface-variant/40 normal-case font-normal">(optional)</span>
              </label>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="e.g. beginner developers"
                className="w-full bg-surface-container-low/70 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:border-violet-500/50 transition-all"
              />
            </div>

            {/* Write Script button */}
            <button
              onClick={handleWriteScript}
              disabled={!topic.trim() || loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-violet-400 text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 transition-all shadow-[0_0_24px_rgba(124,58,237,0.3)]"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                  Writing...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>edit_note</span>
                  Write Script
                </>
              )}
            </button>
          </motion.div>

          {/* Right — Output Panel */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-7 flex flex-col"
          >
            <div className="glass-panel rounded-2xl overflow-hidden backdrop-blur-xl flex flex-col min-h-[500px]">
              {/* Output header */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.07]">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-violet-400" style={{ fontVariationSettings: "'FILL' 1" }}>edit_note</span>
                  <span className="text-xs font-semibold text-on-surface">Script Output</span>
                  {script && (
                    <div className="flex items-center gap-1.5 ml-2">
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400">
                        {wordCount.toLocaleString()} words
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400">
                        ~{estimatedMinutes} min
                      </span>
                    </div>
                  )}
                </div>
                {script && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleCopy}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[11px] text-on-surface-variant hover:text-on-surface hover:bg-white/[0.08] transition-all"
                    >
                      <span className="material-symbols-outlined text-[14px]">{copied ? "check" : "content_copy"}</span>
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <button
                      onClick={handleDownload}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/10 border border-violet-500/20 text-[11px] text-violet-400 hover:bg-violet-500/20 transition-all"
                    >
                      <span className="material-symbols-outlined text-[14px]">download</span>
                      .txt
                    </button>
                  </div>
                )}
              </div>

              {/* Output body */}
              <div className="flex-1 p-5 overflow-y-auto max-h-[70vh] lg:max-h-none">
                {error ? (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center h-full text-center px-4"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-3">
                      <span className="material-symbols-outlined text-3xl text-red-400">error</span>
                    </div>
                    <h4 className="text-on-surface mb-1 font-semibold">Generation Failed</h4>
                    <p className="text-on-surface-variant text-sm max-w-sm">{error}</p>
                  </motion.div>
                ) : loading ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center h-full gap-3"
                  >
                    <div className="relative w-10 h-10">
                      <div className="absolute inset-0 rounded-full border-2 border-violet-500/20" />
                      <div className="absolute inset-0 rounded-full border-t-2 border-violet-400 animate-spin" />
                    </div>
                    <p className="text-[11px] font-semibold text-violet-400/70 uppercase tracking-widest">Writing your script…</p>
                  </motion.div>
                ) : script ? (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <pre className="whitespace-pre-wrap text-sm text-on-surface-variant leading-relaxed font-mono">
                      {script}
                    </pre>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center h-full gap-3 opacity-40"
                  >
                    <div className="w-16 h-16 rounded-2xl border border-dashed border-on-surface-variant/30 flex items-center justify-center">
                      <span className="material-symbols-outlined text-3xl text-on-surface-variant">movie_edit</span>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-on-surface">Awaiting Input</p>
                      <p className="text-xs text-on-surface-variant mt-1">Fill in the details and click Write Script.</p>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
