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

const IMAGE_KEY = "lazywizard-image-session";

const ASPECT_RATIOS = [
  { label: "1:1",  w: 1024, h: 1024, icon: "w-6 h-6", hint: null },
  { label: "3:2",  w: 1024, h: 1024, icon: "w-6 h-4", hint: "landscape 3:2 composition, wide frame" },
  { label: "16:9", w: 1024, h: 1024, icon: "w-6 h-3", hint: "cinematic 16:9 widescreen composition" },
  { label: "9:16", w: 1024, h: 1024, icon: "w-4 h-6", hint: "portrait 9:16 vertical composition, tall frame" },
] as const;

const VISUAL_STYLES = ["Cinematic", "Photorealistic", "Anime", "Digital Art", "Minimalist"] as const;

function getTTLFromLocalStorage(): number {
  try {
    const raw = localStorage.getItem("lazywizard-session-config");
    if (raw) {
      const data = JSON.parse(raw);
      return data?.state?.sessionTTL ?? 10;
    }
  } catch { }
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
  } catch { }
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
  const [negativePrompt, setNegativePrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState(0);
  const [visualStyle, setVisualStyle] = useState<string | null>(null);
  const [highRes, setHighRes] = useState(false);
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

    const ratio = ASPECT_RATIOS[aspectRatio];
    const width = 1024;
    const height = 1024;

    const parts = [prompt.trim()];
    if (ratio.hint) parts.push(ratio.hint);
    if (visualStyle) parts.push(`${visualStyle} style`);
    if (highRes) parts.push("highly detailed, ultra high quality");
    const fullPrompt = parts.join(", ");

    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({ prompt: fullPrompt, negativePrompt: negativePrompt.trim() || undefined, width, height }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Backend error: ${res.status}`);
      } else if (data.imageUrl) {
        setImageUrl(data.imageUrl);
        addActivity({ type: "image", label: `Generated: ${prompt.trim().slice(0, 50)}`, tag: "Image" });
        const session: ImageSession = { imageUrl: data.imageUrl, createdAt: Date.now(), downloaded: false };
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

  const handleReset = () => {
    setAspectRatio(0);
    setVisualStyle(null);
    setNegativePrompt("");
    setHighRes(false);
  };

  return (
    <Layout title="Image Generator">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        <div className="max-w-6xl mx-auto relative z-10">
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left — prompt + result */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              {/* Prompt input */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="relative">
                  <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-pink-500 to-violet-500 opacity-60" />
                  <div className="relative bg-[#111827]/90 backdrop-blur-xl rounded-2xl p-1">
                    <form onSubmit={handleSubmit} className="space-y-3">
                      <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Describe the image in detail. Specify subjects, lighting, environment, and mood..."
                        rows={4}
                        className="w-full bg-transparent border-none rounded-xl px-4 py-3 text-on-surface placeholder:text-gray-500 focus:ring-0 outline-none resize-none text-base"
                      />
                      <div className="flex items-center justify-between px-2 pb-1">
                        <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                          <span className="material-symbols-outlined text-[16px]">tips_and_updates</span>
                          {visualStyle && (
                            <span className="px-2 py-0.5 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[11px] font-semibold">
                              {visualStyle}
                            </span>
                          )}
                          {!visualStyle && "Be descriptive for best results"}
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
                  className="glass-panel rounded-2xl p-4 border-l-4 border-destructive"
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
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 border-b border-white/[0.06] pb-4">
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
                        className="flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 text-on-surface hover:bg-white/10 hover:text-white transition-all"
                      >
                        <span className="material-symbols-outlined text-[16px]">download</span>
                        Download
                      </button>
                    </div>
                  </div>
                  <img src={imageUrl} alt="Generated" className="rounded-xl w-full border border-white/10" />
                </motion.div>
              )}

              {/* Example prompts */}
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
                  <button
                    onClick={handleReset}
                    title="Reset to defaults"
                    className="text-on-surface-variant hover:text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[20px]">restart_alt</span>
                  </button>
                </div>

                {/* Aspect Ratio */}
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest">
                    Aspect Ratio
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {ASPECT_RATIOS.map((ratio, i) => (
                      <button
                        key={ratio.label}
                        onClick={() => setAspectRatio(i)}
                        className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                          aspectRatio === i
                            ? "border-primary/50 bg-primary/10 text-primary shadow-[0_0_10px_rgba(208,188,255,0.1)]"
                            : "border-white/10 bg-surface-container/40 text-on-surface-variant hover:border-white/30 hover:text-on-surface"
                        }`}
                      >
                        <div className={`border-2 border-current rounded-sm ${ratio.icon}`} />
                        <span className="text-[10px] font-semibold">{ratio.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual Style */}
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest">
                    Visual Style
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {VISUAL_STYLES.map((style) => (
                      <button
                        key={style}
                        onClick={() => setVisualStyle(visualStyle === style ? null : style)}
                        className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                          visualStyle === style
                            ? "border-secondary bg-secondary/10 text-secondary shadow-[0_0_10px_rgba(86,220,245,0.1)]"
                            : "border-white/10 bg-surface-container/40 text-on-surface-variant hover:bg-white/5 hover:text-on-surface"
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Negative Prompt */}
                <div className="flex flex-col gap-2">
                  <label className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest">
                    Negative Prompt
                    <span
                      className="material-symbols-outlined text-[16px] text-on-surface-variant/50 cursor-help normal-case"
                      title="Describe what should NOT appear in the image"
                    >
                      info
                    </span>
                  </label>
                  <textarea
                    value={negativePrompt}
                    onChange={(e) => setNegativePrompt(e.target.value)}
                    placeholder="e.g. blurry, low quality, disfigured, text, watermarks..."
                    rows={3}
                    className="w-full bg-surface-container-lowest/50 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-on-surface placeholder:text-outline-variant/60 outline-none resize-none focus:border-secondary/50 focus:ring-1 focus:ring-secondary/20 transition-all"
                  />
                </div>

                {/* Toggles */}
                <div className="flex flex-col gap-3 pt-3 border-t border-white/[0.06]">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-on-surface">High Resolution</p>
                      <p className="text-[11px] text-on-surface-variant">2× output size</p>
                    </div>
                    <button
                      onClick={() => setHighRes(!highRes)}
                      className={`w-11 h-6 rounded-full relative transition-colors duration-200 border ${
                        highRes
                          ? "bg-secondary/20 border-secondary"
                          : "bg-surface-container-high border-white/10"
                      }`}
                    >
                      <span
                        className={`absolute top-1 w-4 h-4 rounded-full transition-all duration-200 ${
                          highRes
                            ? "right-1 bg-secondary shadow-[0_0_8px_rgba(86,220,245,0.8)]"
                            : "left-1 bg-on-surface-variant"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Summary */}
                <div className="text-[11px] text-on-surface-variant/60 pt-1">
                  Output: {(() => {
                    const r = ASPECT_RATIOS[aspectRatio];
                    const m = highRes ? 2 : 1;
                    return `${Math.min(r.w * m, 2048)} × ${Math.min(r.h * m, 2048)}px`;
                  })()}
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
