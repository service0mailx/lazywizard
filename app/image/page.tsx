"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sidebar } from "../components/Sidebar";

export default function ImagePage() {
  const [prompt, setPrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setError("");
    setImageUrl("");

    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), width: 1024, height: 1024 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Backend error: ${res.status}`);
      } else if (data.imageUrl) {
        setImageUrl(data.imageUrl);
      } else {
        setError("No image URL returned");
      }
    } catch (e: any) {
      setError(e.message || "Failed to generate image");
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
            Image Generator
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
                <div className="w-12 h-12 rounded-lg bg-primary-container/10 border border-primary-container/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary-container text-2xl">image</span>
                </div>
                <div>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Generate Image
                  </h2>
                  <p className="text-sm text-on-surface-variant">
                    Describe the image you want to create.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="A futuristic city at sunset with flying cars..."
                  rows={3}
                  className="w-full bg-surface-container-low border border-white/10 rounded-lg px-4 py-3 text-on-surface placeholder:text-outline-variant focus:border-secondary focus:shadow-[0_0_15px_rgba(93,230,255,0.2)] transition-all outline-none resize-none"
                />
                <button
                  type="submit"
                  disabled={loading || !prompt.trim()}
                  className="w-full py-3 px-4 rounded-lg bg-primary text-on-primary font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="animate-spin">⟳</span>
                      Generating...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined">image</span>
                      Generate Image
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

            {imageUrl && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-xl p-6"
              >
                <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-4">
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
                    Generated Image
                  </h3>
                  <a
                    href={imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-secondary text-sm font-semibold hover:underline"
                  >
                    Open Full Size
                  </a>
                </div>
                <img
                  src={imageUrl}
                  alt="Generated"
                  className="rounded-lg w-full border border-white/10"
                />
              </motion.div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
