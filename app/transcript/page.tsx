"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sidebar } from "../components/Sidebar";

export default function TranscriptPage() {
  const [url, setUrl] = useState("");
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError("");
    setTranscript("");

    try {
      const res = await fetch("/api/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Backend error: ${res.status}`);
      } else {
        setTranscript(data.transcript || JSON.stringify(data, null, 2));
      }
    } catch (e: any) {
      setError(e.message || "Failed to fetch transcript");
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
            YouTube Transcript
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
                <div className="w-12 h-12 rounded-lg bg-secondary/10 border border-secondary/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-secondary text-2xl">description</span>
                </div>
                <div>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Extract Transcript
                  </h2>
                  <p className="text-sm text-on-surface-variant">
                    Paste a YouTube URL to extract the transcript.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full bg-surface-container-low border border-white/10 rounded-lg px-4 py-3 text-on-surface placeholder:text-outline-variant focus:border-secondary focus:shadow-[0_0_15px_rgba(93,230,255,0.2)] transition-all outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !url.trim()}
                  className="w-full py-3 px-4 rounded-lg bg-secondary text-on-secondary font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="animate-spin">⟳</span>
                      Extracting...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined">description</span>
                      Extract Transcript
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

            {transcript && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-xl p-6"
              >
                <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-4">
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
                    Transcript
                  </h3>
                  <button
                    onClick={() => navigator.clipboard.writeText(transcript)}
                    className="text-secondary text-sm font-semibold hover:underline"
                  >
                    Copy
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-sm text-on-surface-variant leading-relaxed max-h-[60vh] overflow-auto">
                  {transcript}
                </pre>
              </motion.div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
