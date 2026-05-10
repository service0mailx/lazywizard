"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { isExpired } from "../hooks/useSessionStore";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

interface ImageSession {
  imageUrl: string;
  createdAt: number;
  downloaded: boolean;
}

const IMAGE_KEY = "aivault-image-session";

function getTTLFromLocalStorage(): number {
  try {
    const raw = localStorage.getItem("aivault-session-config");
    if (raw) {
      const data = JSON.parse(raw);
      return data?.state?.sessionTTL ?? 10;
    }
  } catch {
    // ignore
  }
  return 10;
}

function getRemainingMinutes(createdAt: number): number {
  const ttl = getTTLFromLocalStorage();
  if (ttl <= 0) return -1;
  const elapsed = (Date.now() - createdAt) / 1000 / 60;
  return Math.max(0, Math.ceil(ttl - elapsed));
}

function readSession(): ImageSession | null {
  try {
    const raw = sessionStorage.getItem(IMAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
}

function writeSession(session: ImageSession | null) {
  if (session) {
    sessionStorage.setItem(IMAGE_KEY, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(IMAGE_KEY);
  }
}

export default function ImagePage() {
  const [prompt, setPrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const [remaining, setRemaining] = useState(-1);
  const { addActivity } = useActivityStore();
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  useEffect(() => {
    const session = readSession();
    if (session) {
      const ttl = getTTLFromLocalStorage();
      if (session.downloaded || !isExpired(session.createdAt, ttl)) {
        setImageUrl(session.imageUrl);
        setDownloaded(session.downloaded);
        setRemaining(getRemainingMinutes(session.createdAt));
      } else {
        writeSession(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!imageUrl || downloaded) return;
    const id = setInterval(() => {
      const mins = getRemainingMinutes(readSession()?.createdAt ?? Date.now());
      setRemaining(mins);
      if (mins === 0) {
        setImageUrl("");
        writeSession(null);
        clearInterval(id);
      }
    }, 60_000);
    return () => clearInterval(id);
  }, [imageUrl, downloaded]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    const allowed = await checkUsage("image");
    if (!allowed) return;

    setLoading(true);
    setError("");
    setImageUrl("");
    setDownloaded(false);
    setRemaining(-1);

    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({ prompt: prompt.trim(), width: 1024, height: 1024 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Backend error: ${res.status}`);
      } else if (data.imageUrl) {
        setImageUrl(data.imageUrl);
        addActivity({ type: "image", label: `Generated: ${prompt.trim().slice(0, 50)}`, tag: "Image" });
        const session: ImageSession = {
          imageUrl: data.imageUrl,
          createdAt: Date.now(),
          downloaded: false,
        };
        writeSession(session);
        setRemaining(getRemainingMinutes(session.createdAt));
      } else {
        setError("No image URL returned");
      }
    } catch (e: any) {
      setError(e.message || "Failed to generate image");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = useCallback(() => {
    if (!imageUrl) return;
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `generated-image-${Date.now()}.png`;
    a.click();

    const session = readSession();
    if (session) {
      session.downloaded = true;
      writeSession(session);
      setDownloaded(true);
      setRemaining(-1);
    }
  }, [imageUrl]);

  return (
    <Layout title="Image Generator">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        {/* Background glow */}
        <div className="absolute w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(236,72,153,0.06)_0%,transparent_70%)] rounded-full -top-[100px] right-[10%] pointer-events-none z-0" />
        <div className="absolute w-[400px] h-[400px] bg-[radial-gradient(circle,rgba(110,56,255,0.05)_0%,transparent_70%)] rounded-full bottom-[10%] -left-[100px] pointer-events-none z-0" />

        <div className="max-w-3xl mx-auto relative z-10">
          {/* Page Header */}
          <motion.header
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-pink-500/20 to-rose-600/20 border border-pink-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-pink-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-pink-400 text-3xl relative">image</span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Image Generator
            </h1>
            <p className="text-on-surface-variant max-w-md mx-auto">
              Describe the image you want to create. Our AI will generate it in seconds.
            </p>
          </motion.header>

          {/* Input with gradient border */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-6 relative"
          >
            <div className="relative">
              <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-pink-500 to-violet-500 opacity-60" />
              <div className="relative bg-[#111827]/90 backdrop-blur-xl rounded-2xl p-1">
                <form onSubmit={handleSubmit} className="space-y-3">
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="A futuristic city at sunset with flying cars and neon lights..."
                    rows={3}
                    className="w-full bg-transparent border-none rounded-xl px-4 py-3 text-on-surface placeholder:text-gray-500 focus:ring-0 outline-none resize-none text-base"
                  />
                  <div className="flex items-center justify-between px-2 pb-1">
                    <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                      <span className="material-symbols-outlined text-[16px]">tips_and_updates</span>
                      Be descriptive for best results
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !prompt.trim()}
                      className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-pink-500/20"
                    >
                      {loading ? (
                        <>
                          <span className="material-symbols-outlined animate-spin">progress_activity</span>
                          Generating...
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined">auto_awesome</span>
                          Generate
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

          {/* Result */}
          {imageUrl && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-2xl p-5 md:p-6 relative overflow-hidden"
            >
              <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-pink-500/5 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between mb-4 border-b border-white/[0.06] pb-4">
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
                  Generated Image
                </h3>
                <div className="flex items-center gap-3">
                  {remaining > 0 && !downloaded && (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-secondary/10 text-secondary border border-secondary/20">
                      Expires in {remaining}m
                    </span>
                  )}
                  {downloaded && (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                      Saved
                    </span>
                  )}
                  <button
                    onClick={handleDownload}
                    className="text-sm font-semibold bg-gradient-to-r from-pink-500 to-violet-500 bg-clip-text text-transparent hover:opacity-80 transition-opacity"
                  >
                    Download
                  </button>
                </div>
              </div>
              <img
                src={imageUrl}
                alt="Generated"
                className="rounded-xl w-full border border-white/10"
              />
            </motion.div>
          )}

          {/* Empty state examples */}
          {!imageUrl && !loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {[
                "A cyberpunk street scene at night with neon reflections in puddles",
                "An astronaut riding a horse on Mars, digital art style",
                "A minimalist logo for a coffee shop, warm colors, flat design",
                "A magical forest with glowing mushrooms and fireflies",
              ].map((example) => (
                <button
                  key={example}
                  onClick={() => setPrompt(example)}
                  className="text-left px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-on-surface-variant hover:bg-white/10 hover:text-on-surface hover:border-white/20 transition-all"
                >
                  {example}
                </button>
              ))}
            </motion.div>
          )}
        </div>
      </div>
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
