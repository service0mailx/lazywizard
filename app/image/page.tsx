"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { isExpired } from "../hooks/useSessionStore";
import { useActivityStore } from "../hooks/useActivityStore";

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

  // Restore from sessionStorage on mount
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

  // Countdown interval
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
    setLoading(true);
    setError("");
    setImageUrl("");
    setDownloaded(false);
    setRemaining(-1);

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
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-2xl p-6 md:p-8 mb-5 md:mb-6"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500/15 to-orange-500/15 border border-amber-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-amber-400 text-2xl">image</span>
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface tracking-tight">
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
                className="w-full bg-surface-container-low border border-white/[0.08] rounded-xl px-4 py-3 text-on-surface placeholder:text-outline-variant focus:border-secondary focus:shadow-[0_0_15px_rgba(56,189,248,0.1)] transition-all outline-none resize-none"
              />
              <button
                type="submit"
                disabled={loading || !prompt.trim()}
                className="w-full py-3 px-4 rounded-xl btn btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="animate-spin text-lg">&#x27F3;</span>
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
              className="glass-panel rounded-2xl p-5 border-l-4 border-l-destructive/60 mb-5 md:mb-6"
            >
              <p className="text-destructive text-sm font-medium">{error}</p>
            </motion.div>
          )}

          {imageUrl && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-2xl p-6 md:p-8"
            >
              <div className="flex items-center justify-between mb-5 border-b border-white/[0.06] pb-4">
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface">
                  Generated Image
                </h3>
                <div className="flex items-center gap-3">
                  {remaining > 0 && !downloaded && (
                    <span className="badge bg-secondary/10 text-secondary border-secondary/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                      Expires in {remaining}m
                    </span>
                  )}
                  {downloaded && (
                    <span className="badge bg-primary/10 text-primary border-primary/20">
                      <span className="material-symbols-outlined text-[14px]">check</span>
                      Saved
                    </span>
                  )}
                  <button
                    onClick={handleDownload}
                    className="btn btn-secondary text-xs py-2 px-3"
                  >
                    <span className="material-symbols-outlined text-[18px]">download</span>
                    Download
                  </button>
                </div>
              </div>
              <img
                src={imageUrl}
                alt="Generated"
                className="rounded-xl w-full border border-white/10 shadow-lg"
              />
            </motion.div>
          )}
        </div>
      </main>
    </Layout>
  );
}
