"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

type DownloadFormat = "best" | "mp4" | "mp3";
type Quality = "best" | "1080" | "720" | "480";

const FORMATS: { value: DownloadFormat; label: string; icon: string }[] = [
  { value: "best", label: "Best", icon: "high_quality" },
  { value: "mp4", label: "MP4", icon: "videocam" },
  { value: "mp3", label: "MP3", icon: "headphones" },
];

const QUALITIES: { value: Quality; label: string; sub: string }[] = [
  { value: "best", label: "Best", sub: "Max available" },
  { value: "1080", label: "1080p", sub: "Full HD" },
  { value: "720", label: "720p", sub: "HD" },
  { value: "480", label: "480p", sub: "SD" },
];

const platforms = [
  { name: "YouTube", icon: "play_circle" },
  { name: "TikTok", icon: "music_note" },
  { name: "Instagram", icon: "photo_camera" },
  { name: "Twitter/X", icon: "chat" },
  { name: "Facebook", icon: "public" },
];

export default function DownloaderPage() {
  const [url, setUrl] = useState("");
  const [format, setFormat] = useState<DownloadFormat>("best");
  const [quality, setQuality] = useState<Quality>("best");
  const [noWatermark, setNoWatermark] = useState(false);
  const [subtitles, setSubtitles] = useState(false);
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { addActivity } = useActivityStore();
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    const allowed = await checkUsage("download");
    if (!allowed) return;

    setLoading(true);
    setError("");
    setResult("");

    try {
      const res = await fetch("/api/downloader", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({ url: url.trim(), format, quality, noWatermark, subtitles }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Download failed: ${res.status}`);
        return;
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const ext = format === "mp3" ? "mp3" : "mp4";
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `media-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);

      setResult(`Downloaded ${format === "best" ? "video" : format.toUpperCase()} from ${url.trim()}`);
      addActivity({ type: "download", label: `Download: ${url.trim().slice(0, 50)}`, tag: format.toUpperCase() });
    } catch (e: any) {
      setError(e.message || "Failed to process request");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setQuality("best");
    setNoWatermark(false);
    setSubtitles(false);
  };

  return (
    <Layout title="Social Downloader">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        <div className="max-w-6xl mx-auto relative z-10">
          {/* Page Header */}
          <motion.header
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-emerald-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-emerald-400 text-3xl relative">download</span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Social Downloader
            </h1>
            <p className="text-on-surface-variant max-w-md mx-auto">
              Download videos, audio, and images from popular social platforms.
            </p>
          </motion.header>

          {/* Platform badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.05 }}
            className="flex flex-wrap items-center justify-center gap-2 mb-6"
          >
            {platforms.map((p) => (
              <div key={p.name} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-on-surface-variant">
                <span className="material-symbols-outlined text-[14px]">{p.icon}</span>
                {p.name}
              </div>
            ))}
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left — URL input + result */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="relative">
                  <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-emerald-500 to-teal-500 opacity-60" />
                  <div className="relative bg-[#111827]/90 backdrop-blur-xl rounded-2xl p-1">
                    <form onSubmit={handleSubmit} className="space-y-3">
                      <div className="flex items-center px-4 py-3">
                        <span className="material-symbols-outlined text-gray-400 mr-3 text-[20px]">link</span>
                        <input
                          type="text"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          placeholder="Paste a video or post URL..."
                          className="w-full bg-transparent border-none text-on-surface placeholder:text-gray-500 focus:ring-0 outline-none text-base"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-2 pb-1">
                        {/* Format pills */}
                        <div className="flex items-center gap-2">
                          {FORMATS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setFormat(opt.value)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                format === opt.value
                                  ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20"
                                  : "bg-white/5 text-on-surface-variant hover:bg-white/10 border border-white/10"
                              }`}
                            >
                              <span className="material-symbols-outlined text-[14px]">{opt.icon}</span>
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        <button
                          type="submit"
                          disabled={loading || !url.trim()}
                          className="w-full sm:w-auto py-2.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                        >
                          {loading ? (
                            <>
                              <span className="material-symbols-outlined animate-spin">progress_activity</span>
                              Downloading...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined">download</span>
                              Download
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </motion.div>

              {/* Error */}
              {error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="glass-panel rounded-2xl p-4 border-l-4 border-destructive"
                >
                  <p className="text-destructive">{error}</p>
                </motion.div>
              )}

              {/* Success */}
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-panel rounded-2xl p-5 md:p-6 border border-green-500/20 relative overflow-hidden"
                >
                  <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-green-500/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-green-400 text-xl">check_circle</span>
                    </div>
                    <div>
                      <h3 className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface">Download Complete</h3>
                      <p className="text-sm text-on-surface-variant">{result}</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Supported platforms info */}
              {!result && !loading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="glass-panel rounded-2xl p-4 md:p-5"
                >
                  <p className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm">info</span>
                    How to use
                  </p>
                  <ul className="space-y-2 text-sm text-on-surface-variant">
                    <li className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-emerald-400 text-sm mt-0.5">check_circle</span>
                      <span>Paste any public video URL from YouTube, TikTok, Instagram, Twitter/X, or Facebook.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-emerald-400 text-sm mt-0.5">check_circle</span>
                      <span>Choose <strong className="text-on-surface">MP3</strong> for audio-only, <strong className="text-on-surface">MP4</strong> for video, or <strong className="text-on-surface">Best</strong> for max quality.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-emerald-400 text-sm mt-0.5">check_circle</span>
                      <span>Use Advanced Settings to cap resolution or remove TikTok watermarks.</span>
                    </li>
                  </ul>
                </motion.div>
              )}
            </div>

            {/* Right — Advanced Settings */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="lg:col-span-4"
            >
              <div className="glass-panel rounded-2xl p-5 flex flex-col gap-5 sticky top-24">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">tune</span>
                    Advanced Settings
                  </h3>
                  <button onClick={handleReset} title="Reset to defaults" className="text-on-surface-variant hover:text-on-surface transition-colors">
                    <span className="material-symbols-outlined text-[20px]">restart_alt</span>
                  </button>
                </div>

                {/* Quality */}
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest">
                    Video Quality
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {QUALITIES.map((q) => (
                      <button
                        key={q.value}
                        onClick={() => setQuality(q.value)}
                        disabled={format === "mp3"}
                        className={`py-3 px-3 rounded-xl border flex flex-col items-start transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          quality === q.value && format !== "mp3"
                            ? "border-primary/50 bg-primary/10 text-primary shadow-[0_0_10px_rgba(208,188,255,0.1)]"
                            : "border-white/10 bg-surface-container/40 text-on-surface-variant hover:border-white/30 hover:text-on-surface"
                        }`}
                      >
                        <span className="text-sm font-semibold">{q.label}</span>
                        <span className="text-[10px] opacity-70">{q.sub}</span>
                      </button>
                    ))}
                  </div>
                  {format === "mp3" && (
                    <p className="text-[11px] text-on-surface-variant/60">Quality applies to video only</p>
                  )}
                </div>

                {/* Toggles */}
                <div className="flex flex-col gap-4 pt-3 border-t border-white/[0.06]">
                  {/* No Watermark */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-on-surface">No Watermark</p>
                      <p className="text-[11px] text-on-surface-variant">TikTok videos only</p>
                    </div>
                    <button
                      onClick={() => setNoWatermark(!noWatermark)}
                      className={`w-11 h-6 rounded-full relative transition-colors duration-200 border ${
                        noWatermark ? "bg-secondary/20 border-secondary" : "bg-surface-container-high border-white/10"
                      }`}
                    >
                      <span className={`absolute top-1 w-4 h-4 rounded-full transition-all duration-200 ${
                        noWatermark ? "right-1 bg-secondary shadow-[0_0_8px_rgba(86,220,245,0.8)]" : "left-1 bg-on-surface-variant"
                      }`} />
                    </button>
                  </div>

                  {/* Subtitles */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-on-surface">Embed Subtitles</p>
                      <p className="text-[11px] text-on-surface-variant">Auto-generated (EN)</p>
                    </div>
                    <button
                      onClick={() => setSubtitles(!subtitles)}
                      disabled={format === "mp3"}
                      className={`w-11 h-6 rounded-full relative transition-colors duration-200 border disabled:opacity-40 disabled:cursor-not-allowed ${
                        subtitles && format !== "mp3" ? "bg-secondary/20 border-secondary" : "bg-surface-container-high border-white/10"
                      }`}
                    >
                      <span className={`absolute top-1 w-4 h-4 rounded-full transition-all duration-200 ${
                        subtitles && format !== "mp3" ? "right-1 bg-secondary shadow-[0_0_8px_rgba(86,220,245,0.8)]" : "left-1 bg-on-surface-variant"
                      }`} />
                    </button>
                  </div>
                </div>

                {/* Summary */}
                <div className="text-[11px] text-on-surface-variant/60 pt-1 border-t border-white/[0.06] space-y-1">
                  <div className="flex justify-between">
                    <span>Format</span>
                    <span className="text-on-surface-variant font-medium">{format.toUpperCase()}</span>
                  </div>
                  {format !== "mp3" && (
                    <div className="flex justify-between">
                      <span>Quality</span>
                      <span className="text-on-surface-variant font-medium">{quality === "best" ? "Best available" : `Up to ${quality}p`}</span>
                    </div>
                  )}
                  {noWatermark && (
                    <div className="flex justify-between">
                      <span>Watermark</span>
                      <span className="text-emerald-400 font-medium">Removed</span>
                    </div>
                  )}
                  {subtitles && format !== "mp3" && (
                    <div className="flex justify-between">
                      <span>Subtitles</span>
                      <span className="text-emerald-400 font-medium">Embedded</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
