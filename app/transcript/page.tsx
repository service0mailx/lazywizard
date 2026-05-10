"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

type SourceType = "youtube" | "facebook" | "direct";

const sources: { id: SourceType; label: string; icon: string; placeholder: string }[] = [
  { id: "youtube", label: "YouTube", icon: "play_circle", placeholder: "https://youtube.com/watch?v=..." },
  { id: "facebook", label: "Facebook", icon: "public", placeholder: "https://facebook.com/..." },
  { id: "direct", label: "Direct Link", icon: "music_note", placeholder: "https://example.com/video.mp4" },
];

export default function TranscriptPage() {
  const [url, setUrl] = useState("");
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState<SourceType>("youtube");
  const { addActivity } = useActivityStore();
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  const activeSource = sources.find((s) => s.id === source)!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    const allowed = await checkUsage("transcript");
    if (!allowed) return;

    setLoading(true);
    setError("");
    setTranscript("");

    try {
      const res = await fetch("/api/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Backend error: ${res.status}`);
      } else {
        setTranscript(data.transcript || JSON.stringify(data, null, 2));
        addActivity({ type: "transcript", label: `Transcript: ${url.trim().slice(0, 50)}`, tag: source === "youtube" ? "YouTube" : source === "facebook" ? "Facebook" : "Media" });
      }
    } catch (e: any) {
      setError(e.message || "Failed to fetch transcript");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Media Transcript">
      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-5xl mx-auto">
          <header className="mb-6 md:mb-8">
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl md:text-4xl font-bold text-on-surface mb-3 flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-3xl md:text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                graphic_eq
              </span>
              Media Transcription
            </h1>
            <p className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed">
              Extract high-accuracy transcripts from YouTube, Facebook, or direct media links using advanced AI processing.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
            {/* Left: Input & Controls */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface mb-4 flex items-center gap-2 border-b border-white/[0.06] pb-3">
                  <span className="material-symbols-outlined text-secondary">link</span>
                  Source Configuration
                </h2>

                {/* Source tabs */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {sources.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { setSource(s.id); setUrl(""); setTranscript(""); setError(""); }}
                      className={`rounded-lg border p-3 flex flex-col items-center gap-1 transition-all ${
                        source === s.id
                          ? "border-secondary bg-secondary/10 text-secondary"
                          : "border-outline-variant text-on-surface-variant hover:bg-white/5"
                      }`}
                    >
                      <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                      <span className="text-[13px] font-semibold">{s.label}</span>
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="relative">
                    <span className="material-symbols-outlined text-outline absolute left-3 top-1/2 -translate-y-1/2">link</span>
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder={activeSource.placeholder}
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg py-3 pl-10 pr-4 text-on-surface focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/50 transition-all placeholder:text-outline"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider">AI Model Options</span>
                    <span className="bg-secondary/15 text-secondary border border-secondary/30 px-2 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px] animate-pulse">bolt</span>
                      Fast
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !url.trim()}
                    className="w-full py-3 px-4 rounded-lg bg-primary text-on-primary font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(208,188,255,0.2)] hover:shadow-[0_0_25px_rgba(208,188,255,0.4)] active:scale-95"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="material-symbols-outlined animate-spin">progress_activity</span>
                        Transcribing...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <span className="material-symbols-outlined">auto_awesome</span>
                        Start Transcription
                      </span>
                    )}
                  </button>
                </form>
              </motion.div>

              {/* Status card */}
              <div className="glass-panel rounded-2xl p-4 relative overflow-hidden">
                <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20 z-0" />
                <h3 className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-[0.12em] z-10 flex items-center gap-1.5 mb-3">
                  <span className="material-symbols-outlined text-sm">memory</span>
                  Processing Engine Status
                </h3>
                <div className="flex items-center justify-between z-10">
                  <span className="text-on-surface">{loading ? "Processing..." : "System Idle"}</span>
                  <div className="flex items-center gap-1">
                    <span className={`w-2 h-2 rounded-full ${loading ? "bg-secondary animate-pulse" : "bg-outline"}`} />
                    <span className="text-[13px] font-semibold text-on-surface-variant">{loading ? "Running" : "0%"}</span>
                  </div>
                </div>
                <div className="w-full h-1 bg-surface-container-highest rounded-full overflow-hidden z-10 mt-2">
                  <div className={`h-full bg-secondary rounded-full transition-all duration-500 ${loading ? "w-full animate-pulse" : "w-0"}`} />
                </div>
              </div>
            </div>

            {/* Right: Output */}
            <div className="lg:col-span-7 flex flex-col min-h-[400px] md:min-h-[500px]">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl flex flex-col flex-1 relative overflow-hidden"
              >
                <div className="p-4 border-b border-white/[0.04] flex items-center justify-between bg-surface-container/80">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">notes</span>
                    <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-on-surface">
                      Transcript Output
                    </h3>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => transcript && navigator.clipboard.writeText(transcript)}
                      disabled={!transcript}
                      className="p-1.5 text-on-surface-variant hover:text-secondary hover:bg-secondary/10 rounded transition-colors disabled:opacity-30"
                      title="Copy to Clipboard"
                    >
                      <span className="material-symbols-outlined text-sm">content_copy</span>
                    </button>
                    <button
                      onClick={() => {
                        if (!transcript) return;
                        const blob = new Blob([transcript], { type: "text/plain" });
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(blob);
                        a.download = "transcript.txt";
                        a.click();
                      }}
                      disabled={!transcript}
                      className="p-1.5 text-on-surface-variant hover:text-secondary hover:bg-secondary/10 rounded transition-colors disabled:opacity-30"
                      title="Export as TXT"
                    >
                      <span className="material-symbols-outlined text-sm">download</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-4 md:p-6 overflow-y-auto max-h-[60vh] lg:max-h-none">
                  {transcript ? (
                    <pre className="whitespace-pre-wrap text-sm text-on-surface-variant leading-relaxed">
                      {transcript}
                    </pre>
                  ) : error ? (
                    <div className="flex flex-col items-center justify-center text-center h-full px-4">
                      <div className="w-14 h-14 rounded-2xl bg-destructive/10 border border-destructive/15 flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-3xl text-destructive">error</span>
                      </div>
                      <h4 className="text-on-surface mb-1">Transcription Failed</h4>
                      <p className="text-on-surface-variant text-sm max-w-sm">{error}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center h-full px-4">
                      <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-surface-container-highest flex items-center justify-center mb-4 border border-white/[0.04] relative">
                        <div className="absolute inset-0 rounded-full border border-primary/15 animate-[spin_4s_linear_infinite]" />
                        <span className="material-symbols-outlined text-3xl md:text-4xl text-on-surface-variant/50">subtitles_off</span>
                      </div>
                      <h4 className="font-[family-name:var(--font-space-grotesk)] text-lg text-on-surface mb-1">
                        Awaiting Media
                      </h4>
                      <p className="text-on-surface-variant max-w-sm text-sm px-4">
                        Paste a valid URL in the configuration panel and initialize the transcription engine to generate text here.
                      </p>
                    </div>
                  )}
                </div>

                <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
