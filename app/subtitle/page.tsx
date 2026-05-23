"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

type SourceType = "youtube" | "facebook" | "direct";
type JobStatus = "idle" | "processing" | "done" | "error";

const sources: { id: SourceType; label: string; icon: string; placeholder: string }[] = [
  { id: "youtube", label: "YouTube", icon: "play_circle", placeholder: "https://youtube.com/watch?v=..." },
  { id: "facebook", label: "Facebook", icon: "public", placeholder: "https://facebook.com/..." },
  { id: "direct", label: "Direct", icon: "music_note", placeholder: "https://example.com/video.mp4" },
];

const JOB_KEY = "srt-active-job";

function statusMessage(progress: number): string {
  if (progress < 15) return "Connecting to media source...";
  if (progress < 40) return "Downloading audio...";
  if (progress < 75) return "Generating subtitles with Whisper AI...";
  if (progress < 90) return "Formatting SRT file...";
  return "Almost done...";
}

function SubtitlePageInner() {
  const searchParams = useSearchParams();
  const [url, setUrl] = useState("");
  const [source, setSource] = useState<SourceType>("youtube");
  const [srt, setSrt] = useState("");
  const [lineCount, setLineCount] = useState(0);
  const [jobStatus, setJobStatus] = useState<JobStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { addActivity } = useActivityStore();
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  const activeSource = sources.find((s) => s.id === source)!;

  const stopPolling = () => {
    if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; }
  };

  const startPolling = (jobId: string, submittedUrl: string, submittedSource: string) => {
    stopPolling();
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/subtitle?jobId=${jobId}`, {
          headers: { "x-guest-session-id": sessionId },
        });
        if (res.status === 404) {
          stopPolling();
          localStorage.removeItem(JOB_KEY);
          setJobStatus("error");
          setError("Job expired or not found.");
          return;
        }
        const data = await res.json();
        if (data.progress !== undefined) setProgress(data.progress);

        if (data.status === "done") {
          stopPolling();
          localStorage.removeItem(JOB_KEY);
          setJobStatus("done");
          setProgress(100);
          setSrt(data.content || "");
          setLineCount(data.lineCount ?? 0);
          addActivity({
            type: "subtitle",
            label: `Subtitles: ${submittedUrl.slice(0, 50)}`,
            tag: submittedSource === "youtube" ? "YouTube" : submittedSource === "facebook" ? "Facebook" : "Media",
          });
        } else if (data.status === "error") {
          stopPolling();
          localStorage.removeItem(JOB_KEY);
          setJobStatus("error");
          setError(data.error || "Subtitle generation failed");
        }
      } catch {
        // network hiccup — keep polling
      }
    }, 2000);
  };

  // Resume in-progress job on mount (same device via localStorage, or cross-device via ?resume= param)
  useEffect(() => {
    const resumeId = searchParams.get("resume");
    if (resumeId) {
      localStorage.setItem(JOB_KEY, JSON.stringify({ jobId: resumeId, url: "", source: "youtube" }));
      setJobStatus("processing");
      startPolling(resumeId, "", "youtube");
      return () => stopPolling();
    }
    const saved = localStorage.getItem(JOB_KEY);
    if (!saved) return;
    try {
      const { jobId, url: savedUrl, source: savedSource } = JSON.parse(saved);
      setJobStatus("processing");
      setProgress(0);
      startPolling(jobId, savedUrl, savedSource);
    } catch {
      localStorage.removeItem(JOB_KEY);
    }
    return () => stopPolling();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    const allowed = await checkUsage("subtitle");
    if (!allowed) return;

    setSrt("");
    setLineCount(0);
    setError("");
    setProgress(0);
    setJobStatus("processing");

    try {
      const res = await fetch("/api/subtitle", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({ url: url.trim(), source }),
      });
      const data = await res.json();
      if (!res.ok) {
        setJobStatus("error");
        setError(data.code === "MAX_JOBS"
          ? "You already have 3 active jobs in queue. Wait for one to finish before starting another."
          : data.error || `Error: ${res.status}`);
        return;
      }
      localStorage.setItem(JOB_KEY, JSON.stringify({ jobId: data.jobId, url: url.trim(), source }));
      startPolling(data.jobId, url.trim(), source);
    } catch (e: any) {
      setJobStatus("error");
      setError(e.message || "Failed to start subtitle generation");
    }
  };

  const handleReset = () => {
    stopPolling();
    localStorage.removeItem(JOB_KEY);
    setJobStatus("idle");
    setSrt("");
    setLineCount(0);
    setError("");
    setProgress(0);
  };

  const isProcessing = jobStatus === "processing";
  const isDone = jobStatus === "done";

  return (
    <Layout title="Subtitle Generator">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        <div className="max-w-5xl mx-auto relative z-10">
          <motion.header
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/20 border border-amber-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-amber-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-amber-400 text-3xl relative">subtitles</span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Subtitle Generator
            </h1>
            <p className="text-on-surface-variant max-w-md mx-auto">
              Generate accurate .srt subtitle files from YouTube, Facebook, or direct media links.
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
                      onClick={() => { setSource(s.id); setUrl(""); handleReset(); }}
                      disabled={isProcessing}
                      className={`rounded-xl border p-3 flex flex-col items-center gap-1 transition-all disabled:pointer-events-none ${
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

                <div className="relative mb-4">
                  <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-amber-500 to-amber-400 opacity-60" />
                  <div className="relative bg-[#111827]/90 backdrop-blur-xl rounded-2xl p-1">
                    <form onSubmit={handleSubmit} className="space-y-3">
                      <div className="flex items-center px-4 py-3">
                        <span className="material-symbols-outlined text-gray-400 mr-3 text-[20px]">link</span>
                        <input
                          type="text"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          placeholder={activeSource.placeholder}
                          disabled={isProcessing}
                          className="w-full bg-transparent border-none text-on-surface placeholder:text-gray-500 focus:ring-0 outline-none text-base disabled:opacity-50"
                        />
                      </div>
                      <div className="px-2 pb-1">
                        <button
                          type="submit"
                          disabled={isProcessing || !url.trim()}
                          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
                        >
                          {isProcessing ? (
                            <>
                              <span className="material-symbols-outlined animate-spin">progress_activity</span>
                              Generating...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined">auto_awesome</span>
                              Generate Subtitles
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Status panel */}
                <div className="glass-panel rounded-xl p-4 relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20 z-0" />
                  <div className="flex items-center justify-between z-10 relative mb-2">
                    <span className="text-on-surface text-sm">
                      {isProcessing ? statusMessage(progress) : isDone ? "Complete" : "System Idle"}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${isProcessing ? "bg-amber-400 animate-pulse" : isDone ? "bg-green-400" : "bg-gray-500"}`} />
                      <span className="text-[13px] font-semibold text-on-surface-variant">
                        {isProcessing ? `${progress}%` : isDone ? "Done" : "Ready"}
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden z-10 relative">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-500"
                      style={{ width: `${isProcessing || isDone ? progress : 0}%` }}
                    />
                  </div>
                  {isProcessing && (
                    <p className="text-[11px] text-on-surface-variant/60 mt-2 z-10 relative">
                      Processing server-side — safe to close this tab
                    </p>
                  )}
                </div>

                {isDone && (
                  <button
                    onClick={handleReset}
                    className="mt-3 w-full py-2 rounded-xl border border-white/10 text-on-surface-variant text-sm hover:bg-white/5 transition-colors"
                  >
                    Generate another
                  </button>
                )}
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
                    <span className="material-symbols-outlined text-amber-400">subtitles</span>
                    <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-on-surface">
                      SRT Output
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {srt && lineCount > 0 && (
                      <span className="text-xs text-amber-400 font-semibold bg-amber-500/10 border border-amber-500/20 rounded-full px-2 py-0.5">
                        {lineCount} subtitles
                      </span>
                    )}
                    <button
                      onClick={() => srt && navigator.clipboard.writeText(srt)}
                      disabled={!srt}
                      className="p-1.5 text-on-surface-variant hover:text-amber-400 hover:bg-amber-500/10 rounded transition-colors disabled:opacity-30"
                      title="Copy to Clipboard"
                    >
                      <span className="material-symbols-outlined text-sm">content_copy</span>
                    </button>
                    <button
                      onClick={() => {
                        if (!srt) return;
                        const blob = new Blob([srt], { type: "text/plain" });
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(blob);
                        a.download = "subtitles.srt";
                        a.click();
                      }}
                      disabled={!srt}
                      className="p-1.5 text-on-surface-variant hover:text-amber-400 hover:bg-amber-500/10 rounded transition-colors disabled:opacity-30"
                      title="Download as SRT"
                    >
                      <span className="material-symbols-outlined text-sm">download</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-4 md:p-6 overflow-y-auto max-h-[60vh] lg:max-h-none">
                  {srt ? (
                    <pre className="whitespace-pre-wrap text-sm text-on-surface-variant leading-relaxed">{srt}</pre>
                  ) : error ? (
                    <div className="flex flex-col items-center justify-center text-center h-full px-4">
                      <div className="w-14 h-14 rounded-2xl bg-destructive/10 border border-destructive/15 flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-3xl text-destructive">error</span>
                      </div>
                      <h4 className="text-on-surface mb-1">Generation Failed</h4>
                      <p className="text-on-surface-variant text-sm max-w-sm">{error}</p>
                    </div>
                  ) : isProcessing ? (
                    <div className="flex flex-col items-center justify-center text-center h-full px-4">
                      <div className="w-20 h-20 rounded-full bg-surface-container-highest flex items-center justify-center mb-4 border border-amber-400/20 relative">
                        <div className="absolute inset-0 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
                        <span className="material-symbols-outlined text-3xl text-amber-400/70">subtitles</span>
                      </div>
                      <h4 className="font-[family-name:var(--font-space-grotesk)] text-lg text-on-surface mb-1">Processing</h4>
                      <p className="text-on-surface-variant text-sm">{statusMessage(progress)}</p>
                      <p className="text-on-surface-variant/50 text-xs mt-1">Takes 30s – 5 min depending on length</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center h-full px-4">
                      <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-surface-container-highest flex items-center justify-center mb-4 border border-white/[0.04] relative">
                        <div className="absolute inset-0 rounded-full border border-amber-400/20 animate-[spin_4s_linear_infinite]" />
                        <span className="material-symbols-outlined text-3xl md:text-4xl text-on-surface-variant/50">subtitles_off</span>
                      </div>
                      <h4 className="font-[family-name:var(--font-space-grotesk)] text-lg text-on-surface mb-1">Awaiting Media</h4>
                      <p className="text-on-surface-variant max-w-sm text-sm px-4">
                        Generate a .srt file ready for YouTube, Premiere, or any video editor.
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

export default function SubtitlePage() {
  return (
    <Suspense fallback={null}>
      <SubtitlePageInner />
    </Suspense>
  );
}
