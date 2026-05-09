"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";

export default function DownloaderPage() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { addActivity } = useActivityStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError("");
    setResult("");

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: `download media from ${url.trim()}` }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Backend error: ${res.status}`);
      } else {
        setResult(data.results || JSON.stringify(data, null, 2));
        addActivity({ type: "download", label: `Download: ${url.trim().slice(0, 50)}`, tag: "Media" });
      }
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
            className="glass-panel rounded-2xl p-6 md:p-8 mb-5 md:mb-6"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500/15 to-rose-500/15 border border-pink-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-pink-400 text-2xl">download</span>
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface tracking-tight">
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
                className="w-full bg-surface-container-low border border-white/[0.08] rounded-xl px-4 py-3 text-on-surface placeholder:text-outline-variant focus:border-secondary focus:shadow-[0_0_15px_rgba(56,189,248,0.1)] transition-all outline-none"
              />
              <button
                type="submit"
                disabled={loading || !url.trim()}
                className="w-full py-3 px-4 rounded-xl btn btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="animate-spin text-lg">&#x27F3;</span>
                    Processing...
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
              className="glass-panel rounded-2xl p-5 border-l-4 border-l-destructive/60 mb-5 md:mb-6"
            >
              <p className="text-destructive text-sm font-medium">{error}</p>
            </motion.div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-2xl p-6 md:p-8"
            >
              <div className="flex items-center justify-between mb-5 border-b border-white/[0.06] pb-4">
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
                  Result
                </h3>
                <button
                  onClick={() => navigator.clipboard.writeText(result)}
                  className="btn btn-ghost text-xs py-2 px-3"
                >
                  <span className="material-symbols-outlined text-[18px]">content_copy</span>
                  Copy
                </button>
              </div>
              <pre className="whitespace-pre-wrap text-sm text-on-surface-variant leading-relaxed max-h-[60vh] overflow-auto">
                {result}
              </pre>
            </motion.div>
          )}
        </div>
      </main>
    </Layout>
  );
}
