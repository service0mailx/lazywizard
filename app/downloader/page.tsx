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

      // Trigger browser download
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
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-4 md:mb-6"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-lg bg-tertiary-container/10 border border-tertiary-container/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-tertiary-container text-2xl">download</span>
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                  Download Media
                </h2>
                <p className="text-sm text-on-surface-variant">
                  Paste a URL from YouTube, TikTok, Instagram, or Twitter/X.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-surface-container-low border border-white/10 rounded-lg px-4 py-3 text-on-surface placeholder:text-outline-variant focus:border-secondary focus:shadow-[0_0_15px_rgba(93,230,255,0.2)] transition-all outline-none"
              />

              <div className="flex items-center gap-2">
                <span className="text-sm text-on-surface-variant">Format:</span>
                {([
                  { value: "best", label: "Best Quality" },
                  { value: "mp4", label: "MP4 Video" },
                  { value: "mp3", label: "MP3 Audio" },
                ] as { value: DownloadFormat; label: string }[]).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormat(opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                      format === opt.value
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-highest text-on-surface-variant hover:bg-white/5"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading || !url.trim()}
                className="w-full py-3 px-4 rounded-lg bg-tertiary-container text-on-tertiary-container font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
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
            </form>
          </motion.div>

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-panel rounded-2xl p-4 border-l-4 border-destructive mb-4 md:mb-6"
            >
              <p className="text-destructive">{error}</p>
            </motion.div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-2xl p-5 md:p-6 border-l-4 border-green-400"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="material-symbols-outlined text-green-400">check_circle</span>
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
                  Download Complete
                </h3>
              </div>
              <p className="text-sm text-on-surface-variant">{result}</p>
            </motion.div>
          )}
        </div>
      </main>
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
