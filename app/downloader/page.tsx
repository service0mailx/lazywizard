"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sidebar } from "../components/Sidebar";

export default function DownloaderPage() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      }
    } catch (e: any) {
      setError(e.message || "Failed to process request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 md:ml-64">
        <header className="border-b border-white/10 px-6 py-4 flex items-center justify-center glass-panel sticky top-0 z-30">
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
            Social Downloader
          </h1>
        </header>

        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-xl p-6 mb-6"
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
                <button
                  type="submit"
                  disabled={loading || !url.trim()}
                  className="w-full py-3 px-4 rounded-lg bg-tertiary-container text-on-tertiary-container font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="animate-spin">⟳</span>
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
                className="glass-panel rounded-xl p-4 border-l-4 border-destructive mb-6"
              >
                <p className="text-destructive">{error}</p>
              </motion.div>
            )}

            {result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-xl p-6"
              >
                <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-4">
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
                    Result
                  </h3>
                  <button
                    onClick={() => navigator.clipboard.writeText(result)}
                    className="text-secondary text-sm font-semibold hover:underline"
                  >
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
      </div>
    </div>
  );
}
