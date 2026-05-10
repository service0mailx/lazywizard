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
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloadReady, setDownloadReady] = useState(false);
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
    setDownloadReady(false);

    try {
      const res = await fetch("/api/downloader", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({ url: url.trim(), format }),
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

      setResult(`Downloaded ${format.toUpperCase()} from ${url.trim()}`);
      setDownloadReady(true);
      addActivity({ type: "download", label: `Download: ${url.trim().slice(0, 50)}`, tag: format.toUpperCase() });
    } catch (e: any) {
      setError(e.message || "Failed to process request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Social Downloader">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        {/* Background glow */}
        <div className="absolute w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(16,185,129,0.06)_0%,transparent_70%)] rounded-full -top-[100px] right-[10%] pointer-events-none z-0" />
        <div className="absolute w-[400px] h-[400px] bg-[radial-gradient(circle,rgba(110,56,255,0.05)_0%,transparent_70%)] rounded-full bottom-[10%] -left-[100px] pointer-events-none z-0" />

        <div className="max-w-3xl mx-auto relative z-10">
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

          {/* Platforms */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="flex flex-wrap items-center justify-center gap-2 mb-6"
          >
            {platforms.map((p) => (
              <div
                key={p.name}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-[14px]">{p.icon}</span>
                {p.name}
              </div>
            ))}
          </motion.div>

          {/* Input with gradient border */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-6 relative"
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

                  <div className="flex items-center justify-between px-2 pb-1">
                    <div className="flex items-center gap-2">
                      {([
                        { value: "best" as DownloadFormat, label: "Best" },
                        { value: "mp4" as DownloadFormat, label: "MP4" },
                        { value: "mp3" as DownloadFormat, label: "MP3" },
                      ]).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setFormat(opt.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            format === opt.value
                              ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20"
                              : "bg-white/5 text-on-surface-variant hover:bg-white/10 border border-white/10"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !url.trim()}
                      className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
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
              className="glass-panel rounded-2xl p-4 border-l-4 border-destructive mb-6"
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
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-green-400 text-xl">check_circle</span>
                </div>
                <div>
                  <h3 className="font-semibold text-on-surface">Download Complete</h3>
                  <p className="text-sm text-on-surface-variant">{result}</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
