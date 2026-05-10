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

const sources: { id: SourceType; label: string; icon: string; placeholder: string; gradient: string }[] = [
  { id: "youtube", label: "YouTube", icon: "play_circle", placeholder: "https://youtube.com/watch?v=...", gradient: "from-red-500 to-orange-500" },
  { id: "facebook", label: "Facebook", icon: "public", placeholder: "https://facebook.com/...", gradient: "from-blue-500 to-indigo-500" },
  { id: "direct", label: "Direct", icon: "music_note", placeholder: "https://example.com/video.mp4", gradient: "from-violet-500 to-purple-500" },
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
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        {/* Background glow */}
        <div className="absolute w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(245,158,11,0.06)_0%,transparent_70%)] rounded-full -top-[100px] right-[10%] pointer-events-none z-0" />
        <div className="absolute w-[400px] h-[400px] bg-[radial-gradient(circle,rgba(110,56,255,0.05)_0%,transparent_70%)] rounded-full bottom-[10%] -left-[100px] pointer-events-none z-0" />

        <div className="max-w-5xl mx-auto relative z-10">
          {/* Page Header */}
          <motion.header
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-600/20 border border-amber-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-amber-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-amber-400 text-3xl relative">graphic_eq</span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Media Transcription
            </h1>
            <p className="text-on-surface-variant max-w-md mx-auto">
              Extract high-accuracy transcripts from YouTube, Facebook, or direct media links.
            </p>
          </motion.header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
            {/* Left: Input */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                {/* Source tabs */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {sources.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { setSource(s.id); setUrl(""); setTranscript(""); setError(""); }}
                      className={`rounded-xl border p-3 flex flex-col items-center gap-1 transition-all ${
                        source === s.id
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                          : "border-white/10 text-on-surface-variant hover:bg-white/5 hover:border-white/20"
                      }`}
                    >
                      <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                      <span className="text-[13px] font-semibold">{s.label}</span>
                    </button>
                  ))}
                </div>

                {/* Gradient border input */}
                <div className="relative mb-4">
                  <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-amber-500 to-orange-500 opacity-60" />
                  <div className="relative bg-[#111827]/90 backdrop-blur-xl rounded-2xl p-1">
                    <form onSubmit={handleSubmit} className="space-y-3">
                      <div className="flex items-center px-4 py-3">
                        <span className="material-symbols-outlined text-gray-400 mr-3 text-[20px]">link</span>
                        <input
                          type="text"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          placeholder={activeSource.placeholder}
                          className="w-full bg-transparent border-none text-on-surface placeholder:text-gray-500 focus:ring-0 outline-none text-base"
                        />
                      </div>
                      <div className="px-2 pb-1">
                        <button
                          type="submit"
                          disabled={loading || !url.trim()}
                          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
                        >
                          {loading ? (
                            <>
                              <span className="material-symbols-outlined animate-spin">progress_activity</span>
                              Transcribing...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined">auto_awesome</span>
                              Transcribe
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Status */}
                <div className="glass-panel rounded-xl p-4 relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20 z-0" />
                  <div className="flex items-center justify-between z-10 relative">
                    <span className="text-on-surface text-sm">{loading ? "Processing..." : "System Idle"}</span>
                    <div className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${loading ? "bg-amber-400 animate-pulse" : "bg-gray-500"}`} />
                      <span className="text-[13px] font-semibold text-on-surface-variant">{loading ? "Running" : "Ready"}</span>
                    </div>
                  </div>
                  <div className="w-full h-1 bg-surface-container-highest rounded-full overflow-hidden z-10 relative mt-2">
                    <div className={`h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500 ${loading ? "w-full animate-pulse" : "w-0"}`} />
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right: Output */}
            <div className="lg:col-span-7 flex flex-col min-h-[400px] md:min-h-[500px]">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="glass-panel rounded-2xl flex flex-col flex-1 relative overflow-hidden"
              >
                <div className="p-4 border-b border-white/[0.04] flex items-center justify-between bg-surface-container/80">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-amber-400">notes</span>
                    <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-on-surface">
                      Transcript Output
                    </h3>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => transcript && navigator.clipboard.writeText(transcript)}
                      disabled={!transcript}
                      className="p-1.5 text-on-surface-variant hover:text-amber-400 hover:bg-amber-500/10 rounded transition-colors disabled:opacity-30"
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
                      className="p-1.5 text-on-surface-variant hover:text-amber-400 hover:bg-amber-500/10 rounded transition-colors disabled:opacity-30"
                      title="Export as TXT"
                    >
                      <span className="material-symbols-outlined text-sm">download</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-4 md:p-6 overflow-y-auto max-h-[60vh] lg:max-h-none">
                  {transcript ? (
                    <pre className="whitespace-pre-wrap text-sm text-on-surface-variant leading-relaxed">{transcript}</pre>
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
                        <div className="absolute inset-0 rounded-full border border-amber-400/20 animate-[spin_4s_linear_infinite]" />
                        <span className="material-symbols-outlined text-3xl md:text-4xl text-on-surface-variant/50">subtitles_off</span>
                      </div>
                      <h4 className="font-[family-name:var(--font-space-grotesk)] text-lg text-on-surface mb-1">Awaiting Media</h4>
                      <p className="text-on-surface-variant max-w-sm text-sm px-4">
                        Paste a valid URL and click Transcribe to generate text here.
                      </p>
                    </div>
                  )}
                </div>

                <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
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
