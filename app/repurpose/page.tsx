"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "../components/Layout";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { useActivityStore } from "../hooks/useActivityStore";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

const PLATFORMS = [
  { id: "twitter_thread", label: "Twitter/X Thread", icon: "tag" },
  { id: "instagram", label: "Instagram", icon: "photo_camera" },
  { id: "linkedin", label: "LinkedIn", icon: "work" },
  { id: "youtube_description", label: "YouTube Description", icon: "smart_display" },
  { id: "tiktok", label: "TikTok", icon: "music_video" },
  { id: "email", label: "Email Newsletter", icon: "mail" },
];

interface RepurposeResult {
  platform: string;
  label: string;
  content: string;
  charCount: number;
}

export default function RepurposePage() {
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const { addActivity } = useActivityStore();

  const [content, setContent] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["twitter_thread", "instagram"]);
  const [results, setResults] = useState<RepurposeResult[]>([]);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const togglePlatform = (id: string) => {
    setSelectedPlatforms(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const handleRepurpose = async () => {
    if (!content.trim() || !selectedPlatforms.length) return;
    const allowed = await checkUsage("repurpose");
    if (!allowed) return;

    setLoading(true);
    setError("");
    setResults([]);
    setActiveTab(0);

    try {
      const sessionId = typeof window !== "undefined"
        ? localStorage.getItem("guest-session-id") || ""
        : "";

      const res = await fetch("/api/repurpose", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({ content: content.trim(), platforms: selectedPlatforms }),
      });

      if (res.status === 429) {
        setShowModal(true);
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to repurpose content. Please try again.");
        return;
      }

      setResults(data.results || []);
      addActivity({
        type: "repurpose",
        label: "Repurposed: " + content.slice(0, 40) + "...",
        tag: selectedPlatforms.length + " platforms",
      });
    } catch {
      setError("Failed to repurpose content. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const canSubmit = content.trim().length > 0 && selectedPlatforms.length > 0 && !loading;

  return (
    <Layout title="Content Repurposer">
      <div className="min-h-[calc(100dvh-60px)] lg:min-h-[calc(100dvh-72px)] px-4 md:px-6 py-6 md:py-8 max-w-4xl mx-auto">

        {/* Page header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
              <span
                className="material-symbols-outlined text-rose-400 text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                recycling
              </span>
            </div>
            <div>
              <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface">
                Content Repurposer
              </h1>
              <p className="text-xs text-on-surface-variant">
                Paste any content. Get it formatted for every platform instantly.
              </p>
            </div>
          </div>
        </motion.div>

        <div className="flex flex-col gap-6">

          {/* Input Panel */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="bg-surface-container/40 border border-white/[0.07] rounded-2xl p-5 backdrop-blur-sm"
          >
            {/* Content textarea */}
            <div className="mb-5">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">
                Your Content
              </label>
              <div className="bg-surface-container-low/70 border border-white/[0.08] rounded-xl px-4 py-3 focus-within:border-rose-500/50 focus-within:shadow-[0_0_15px_rgba(244,63,94,0.10)] transition-all">
                <textarea
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  rows={8}
                  placeholder="Paste your video transcript, blog post, article, or any content here..."
                  className="w-full bg-transparent border-none text-on-surface placeholder:text-gray-500 focus:ring-0 outline-none text-sm leading-relaxed resize-none"
                />
              </div>
              {content.length > 0 && (
                <p className="text-[11px] text-on-surface-variant/40 mt-1.5 text-right">
                  {content.length.toLocaleString()} characters
                </p>
              )}
            </div>

            {/* Platform checkboxes */}
            <div>
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">
                Target Platforms
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {PLATFORMS.map(platform => {
                  const isChecked = selectedPlatforms.includes(platform.id);
                  return (
                    <button
                      key={platform.id}
                      onClick={() => togglePlatform(platform.id)}
                      className={`border rounded-xl p-3 flex items-center gap-2 cursor-pointer transition-all text-left ${
                        isChecked
                          ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                          : "border-white/10 text-on-surface-variant hover:bg-white/5"
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-[18px] shrink-0 ${isChecked ? "text-rose-400" : "text-on-surface-variant/50"}`}
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        {platform.icon}
                      </span>
                      <span className="text-xs font-semibold leading-tight">{platform.label}</span>
                      {isChecked && (
                        <span className="ml-auto shrink-0">
                          <span className="material-symbols-outlined text-[14px] text-rose-400">check_circle</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedPlatforms.length > 0 && (
                <p className="text-[11px] text-on-surface-variant/40 mt-2">
                  {selectedPlatforms.length} platform{selectedPlatforms.length !== 1 ? "s" : ""} selected
                </p>
              )}
            </div>

            {/* Repurpose button */}
            <button
              onClick={handleRepurpose}
              disabled={!canSubmit}
              className="mt-5 w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-[0_0_24px_rgba(244,63,94,0.25)]"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                  Repurposing...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>recycling</span>
                  Repurpose Content
                </>
              )}
            </button>
          </motion.div>

          {/* Output Panel */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-surface-container/40 border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-sm"
          >
            {/* Panel header */}
            <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.07]">
              <span className="material-symbols-outlined text-[16px] text-rose-400">output</span>
              <span className="text-xs font-semibold text-on-surface">Repurposed Output</span>
              {results.length > 0 && (
                <span className="ml-auto text-[11px] text-on-surface-variant/50">
                  {results.length} platform{results.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>

            <div className="min-h-[260px]">
              <AnimatePresence mode="wait">
                {error ? (
                  /* Error state */
                  <motion.div
                    key="error"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="p-5"
                  >
                    <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
                      <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
                      <span>{error}</span>
                    </div>
                  </motion.div>
                ) : loading ? (
                  /* Loading state */
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center py-20 gap-4"
                  >
                    <div className="relative w-12 h-12">
                      <div className="absolute inset-0 rounded-full border-2 border-rose-500/20" />
                      <div className="absolute inset-0 rounded-full border-t-2 border-rose-500 animate-spin" />
                    </div>
                    <p className="text-[11px] font-semibold text-rose-400/70 uppercase tracking-widest">
                      Repurposing for {selectedPlatforms.length} platform{selectedPlatforms.length !== 1 ? "s" : ""}...
                    </p>
                  </motion.div>
                ) : results.length > 0 ? (
                  /* Results state — tabbed */
                  <motion.div
                    key="results"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    {/* Tab bar */}
                    <div className="flex gap-1 px-5 pt-4 pb-0 overflow-x-auto scrollbar-none">
                      {results.map((result, idx) => (
                        <button
                          key={result.platform}
                          onClick={() => setActiveTab(idx)}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs font-semibold whitespace-nowrap border-b-2 transition-all ${
                            activeTab === idx
                              ? "text-rose-400 border-rose-500 bg-rose-500/10"
                              : "text-on-surface-variant/60 border-transparent hover:text-on-surface-variant hover:bg-white/[0.04]"
                          }`}
                        >
                          {result.label}
                        </button>
                      ))}
                    </div>

                    {/* Tab content */}
                    <div className="p-5">
                      {results[activeTab] && (
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                          >
                            {/* Content header with char count + copy */}
                            <div className="flex items-center justify-between mb-3">
                              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400">
                                <span className="material-symbols-outlined text-[12px]">text_fields</span>
                                {results[activeTab].charCount.toLocaleString()} chars
                              </span>
                              <button
                                onClick={() => handleCopy(results[activeTab].content, activeTab)}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[11px] text-on-surface-variant hover:text-on-surface hover:bg-white/[0.08] transition-all"
                              >
                                <span className="material-symbols-outlined text-[14px]">
                                  {copiedIdx === activeTab ? "check" : "content_copy"}
                                </span>
                                {copiedIdx === activeTab ? "Copied!" : "Copy"}
                              </button>
                            </div>

                            {/* Output text */}
                            <div className="bg-surface-container-low/50 border border-white/[0.06] rounded-xl p-4">
                              <pre className="whitespace-pre-wrap text-sm text-on-surface-variant leading-relaxed font-sans">
                                {results[activeTab].content}
                              </pre>
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  /* Empty state */
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center py-20 gap-3 opacity-40"
                  >
                    <div className="w-14 h-14 rounded-full border border-dashed border-on-surface-variant/30 flex items-center justify-center">
                      <span className="material-symbols-outlined text-2xl text-on-surface-variant">auto_awesome</span>
                    </div>
                    <p className="text-sm text-on-surface-variant text-center max-w-[240px]">
                      Select platforms above and click Repurpose
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

        </div>
      </div>

      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
