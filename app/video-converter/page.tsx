"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

// ─── Format definitions ───────────────────────────────────────────────────────

const VIDEO_FORMATS = [
  { value: "mp4",  label: "MP4",  icon: "videocam",  sub: "H.264 · Universal" },
  { value: "mkv",  label: "MKV",  icon: "movie",     sub: "H.264 · Open" },
  { value: "webm", label: "WebM", icon: "web",        sub: "VP9 · Web" },
  { value: "avi",  label: "AVI",  icon: "video_file", sub: "MPEG4 · Classic" },
  { value: "mov",  label: "MOV",  icon: "slow_motion_video", sub: "H.264 · Apple" },
  { value: "gif",  label: "GIF",  icon: "gif_box",   sub: "Animated loop" },
] as const;

const AUDIO_FORMATS = [
  { value: "mp3",  label: "MP3",  icon: "headphones",   sub: "320kbps · Lossy" },
  { value: "m4a",  label: "M4A",  icon: "audio_file",   sub: "AAC · Apple" },
  { value: "ogg",  label: "OGG",  icon: "graphic_eq",   sub: "Vorbis · Open" },
  { value: "wav",  label: "WAV",  icon: "waveform",     sub: "PCM · Lossless" },
  { value: "flac", label: "FLAC", icon: "high_quality", sub: "FLAC · Lossless" },
] as const;

const QUALITIES = [
  { value: "low",      label: "Fast",     sub: "Smallest file" },
  { value: "medium",   label: "Balanced", sub: "Recommended" },
  { value: "high",     label: "High",     sub: "Best quality" },
  { value: "lossless", label: "Lossless", sub: "No compression" },
] as const;

const RESOLUTIONS = [
  { value: "original", label: "Original", sub: "Keep source" },
  { value: "1080p",    label: "1080p",    sub: "Full HD" },
  { value: "720p",     label: "720p",     sub: "HD" },
  { value: "480p",     label: "480p",     sub: "Standard" },
] as const;

const AUDIO_FORMAT_VALUES = AUDIO_FORMATS.map((f) => f.value as string);

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatRemaining(secs: number) {
  if (secs > 120) return `~${Math.ceil(secs / 60)} min remaining`;
  if (secs > 60) return `~${Math.floor(secs / 60)}m ${Math.ceil(secs % 60)}s remaining`;
  return `~${Math.ceil(secs)}s remaining`;
}

function formatExpiry(secs: number) {
  if (secs <= 0) return "Expired";
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

interface DoneJob {
  jobId: string;
  filename: string;
  size: number;
  expiresAt: number;
}

const ACCEPT = "video/*,.mkv,.avi,.mov,.webm,.wmv,.flv,.3gp,.ts,.m4v,.mp4";

export default function VideoConverterPage() {
  useGuestSession();
  const { addActivity } = useActivityStore();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  // File
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Settings
  const [category, setCategory] = useState<"video" | "audio">("video");
  const [format, setFormat] = useState("mp4");
  const [quality, setQuality] = useState("medium");
  const [resolution, setResolution] = useState("original");
  const [trimStart, setTrimStart] = useState("");
  const [trimEnd, setTrimEnd] = useState("");
  const [stripAudio, setStripAudio] = useState(false);

  // State
  const [converting, setConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [displayProgress, setDisplayProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<{ filename: string; size: number } | null>(null);
  const [doneJob, setDoneJob] = useState<DoneJob | null>(null);
  const [expiresIn, setExpiresIn] = useState(0);
  const [error, setError] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fakeProgressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeJobRef = useRef<{ jobId: string; filename: string } | null>(null);
  const startTimeRef = useRef<number>(0);
  const isReturningRef = useRef(false);

  // On mount: restore completed job OR resume in-progress job
  useEffect(() => {
    // Check for completed job first (user returning after conversion finished)
    const doneSaved = typeof window !== "undefined" ? localStorage.getItem("vc-done-job") : null;
    if (doneSaved) {
      try {
        const parsed: DoneJob = JSON.parse(doneSaved);
        if (parsed.expiresAt > Date.now()) {
          setDoneJob(parsed);
          setResult({ filename: parsed.filename, size: parsed.size });
          return; // don't also resume active job
        } else {
          localStorage.removeItem("vc-done-job");
        }
      } catch {}
    }

    // Check for in-progress job
    const activeSaved = typeof window !== "undefined" ? localStorage.getItem("vc-active-job") : null;
    if (!activeSaved) return;
    try {
      const { jobId, filename } = JSON.parse(activeSaved);
      if (!jobId) return;
      activeJobRef.current = { jobId, filename };
      isReturningRef.current = true;
      setConverting(true);
      setProgress(0);
      setDisplayProgress(0);
      setElapsed(0);
      startElapsedTimer();
      startFakeProgress();
      resumePolling(jobId, filename);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (elapsedRef.current) clearInterval(elapsedRef.current);
      if (fakeProgressRef.current) clearInterval(fakeProgressRef.current);
    };
  }, []);

  // Expiry countdown for done job
  useEffect(() => {
    if (!doneJob) return;
    const update = () => {
      const remaining = Math.max(0, Math.floor((doneJob.expiresAt - Date.now()) / 1000));
      setExpiresIn(remaining);
      if (remaining === 0) { setDoneJob(null); setResult(null); localStorage.removeItem("vc-done-job"); }
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [doneJob]);

  // Status message based on display progress
  useEffect(() => {
    if (!converting) return;
    if (displayProgress < 5) setStatusMsg("Uploading…");
    else if (displayProgress < 15) setStatusMsg("Preparing…");
    else if (displayProgress < 30) setStatusMsg(isAudio ? "Analyzing audio…" : "Analyzing video…");
    else if (displayProgress < 65) setStatusMsg(isAudio ? "Extracting audio…" : "Converting video…");
    else if (displayProgress < 88) setStatusMsg(isAudio ? "Encoding audio…" : "Encoding output…");
    else setStatusMsg("Finishing up…");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayProgress, converting]);

  const startElapsedTimer = () => {
    setElapsed(0);
    if (elapsedRef.current) clearInterval(elapsedRef.current);
    let t = 0;
    elapsedRef.current = setInterval(() => { t += 1; setElapsed(t); }, 1000);
  };

  const stopElapsedTimer = () => {
    if (elapsedRef.current) { clearInterval(elapsedRef.current); elapsedRef.current = null; }
  };

  const startFakeProgress = () => {
    setDisplayProgress(0);
    startTimeRef.current = Date.now();
    if (fakeProgressRef.current) clearInterval(fakeProgressRef.current);
    let fake = 0;
    fakeProgressRef.current = setInterval(() => {
      // Slow down as we approach 80% ceiling
      const inc = fake < 15 ? 3 : fake < 40 ? 1.5 : fake < 65 ? 0.6 : fake < 80 ? 0.15 : 0;
      fake = Math.min(80, fake + inc);
      setDisplayProgress(prev => Math.max(prev, fake));
    }, 1000);
  };

  const stopFakeProgress = () => {
    if (fakeProgressRef.current) { clearInterval(fakeProgressRef.current); fakeProgressRef.current = null; }
  };

  const resumePolling = (jobId: string, outFilename: string) => {
    pollRef.current = setInterval(async () => {
      try {
        const statusRes = await fetch(`/api/video-converter?jobId=${jobId}`, {
          headers: { "x-guest-session-id": sessionId },
        });
        if (statusRes.status === 404) {
          clearInterval(pollRef.current!);
          stopFakeProgress();
          stopElapsedTimer();
          localStorage.removeItem("vc-active-job");
          setError("Conversion not found — the server may have restarted. Please try again.");
          setConverting(false);
          return;
        }
        if (!statusRes.ok) return;
        const status = await statusRes.json();

        // Snap displayProgress to real progress when real is higher
        if (typeof status.progress === "number" && status.progress > 0) {
          setProgress(status.progress);
          setDisplayProgress(prev => Math.max(prev, status.progress));
          // Estimate time remaining
          if (status.progress > 3 && startTimeRef.current) {
            const el = (Date.now() - startTimeRef.current) / 1000;
            const remaining = (el / status.progress) * (100 - status.progress);
            setTimeRemaining(remaining > 2 ? remaining : null);
          }
        }

        if (status.status === "done") {
          clearInterval(pollRef.current!);
          stopFakeProgress();
          stopElapsedTimer();
          localStorage.removeItem("vc-active-job");
          const expiresAt = status.expiresAt || (Date.now() + 10 * 60 * 1000);
          const doneJobData: DoneJob = { jobId, filename: outFilename, size: status.size || 0, expiresAt };
          localStorage.setItem("vc-done-job", JSON.stringify(doneJobData));
          setDisplayProgress(100);
          setProgress(100);
          setTimeRemaining(null);
          setConverting(false);
          setResult({ filename: outFilename, size: status.size || 0 });
          setDoneJob(doneJobData);
          // Auto-download on first completion (not on page return)
          if (!isReturningRef.current) {
            const a = document.createElement("a");
            a.href = `/api/video-converter?jobId=${jobId}&action=download`;
            a.download = outFilename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }
        } else if (status.status === "error") {
          clearInterval(pollRef.current!);
          stopFakeProgress();
          stopElapsedTimer();
          localStorage.removeItem("vc-active-job");
          setError(status.error || "Conversion failed");
          setConverting(false);
        }
      } catch (err: any) {
        if (err.message?.includes("Job expired")) {
          clearInterval(pollRef.current!);
          stopFakeProgress();
          stopElapsedTimer();
          localStorage.removeItem("vc-active-job");
          setError(err.message);
          setConverting(false);
        }
      }
    }, 1000);
  };

  const isAudio = AUDIO_FORMAT_VALUES.includes(format);

  // When switching category, pick default format
  const switchCategory = (cat: "video" | "audio") => {
    setCategory(cat);
    setFormat(cat === "video" ? "mp4" : "mp3");
    setStripAudio(false);
    setError("");
    setResult(null);
  };

  // GIF has no audio
  useEffect(() => {
    if (format === "gif") setStripAudio(false);
  }, [format]);

  const onFileSelect = useCallback((f: File) => {
    setFile(f);
    setError("");
    setResult(null);
    setProgress(0);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) onFileSelect(f);
  }, [onFileSelect]);

  const handleReset = () => {
    setQuality("medium");
    setResolution("original");
    setTrimStart("");
    setTrimEnd("");
    setStripAudio(false);
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || converting) return;

    const allowed = await checkUsage("video-converter");
    if (!allowed) return;

    setConverting(true);
    setError("");
    setResult(null);
    setDoneJob(null);
    setProgress(0);
    setDisplayProgress(0);
    setTimeRemaining(null);
    isReturningRef.current = false;
    localStorage.removeItem("vc-done-job");
    // Start progress animation immediately (covers upload phase too)
    startElapsedTimer();
    startFakeProgress();

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("format", format);
      fd.append("quality", quality);
      fd.append("resolution", isAudio ? "original" : resolution);
      if (trimStart) fd.append("trimStart", trimStart);
      if (trimEnd) fd.append("trimEnd", trimEnd);
      fd.append("stripAudio", String(stripAudio && !isAudio));

      // Step 1: Upload + start conversion — returns jobId when upload completes
      const startRes = await fetch("/api/video-converter", {
        method: "POST",
        headers: { "x-guest-session-id": sessionId },
        body: fd,
      });

      if (!startRes.ok) {
        const data = await startRes.json().catch(() => ({}));
        throw new Error(data.code === "MAX_JOBS"
          ? "You already have 3 active jobs in queue. Wait for one to finish before starting another."
          : data.error || `Server error (${startRes.status})`);
      }

      const { jobId, filename: outFilename } = await startRes.json();

      // Save job to localStorage so user can navigate away and come back
      localStorage.setItem("vc-active-job", JSON.stringify({ jobId, filename: outFilename }));
      activeJobRef.current = { jobId, filename: outFilename };
      // Bump fake progress past upload phase (≥15%) so status transitions to "Analyzing…"
      setDisplayProgress(prev => Math.max(prev, 15));

      // Step 2: Poll for real progress — short requests, no mobile timeout
      resumePolling(jobId, outFilename);

      addActivity({
        type: "video-converter",
        label: `Converted: ${file.name.slice(0, 40)} → .${format.toUpperCase()}`,
        tag: isAudio ? "Audio" : "Video",
      });

    } catch (e: any) {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      stopFakeProgress();
      stopElapsedTimer();
      setProgress(0);
      setDisplayProgress(0);
      setError(e.message || "Conversion failed");
      setConverting(false);
    }
  };

  const currentFormats = category === "video" ? VIDEO_FORMATS : AUDIO_FORMATS;

  return (
    <Layout title="Video Converter">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        <div className="max-w-6xl mx-auto relative z-10">

          {/* ── Page Header ── */}
          <motion.header
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500/20 to-amber-600/20 border border-orange-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-orange-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-orange-400 text-3xl relative">video_settings</span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Video Converter
            </h1>
            <p className="text-on-surface-variant max-w-md mx-auto">
              Convert video files to any format, or extract audio — powered by ffmpeg on our servers.
            </p>
          </motion.header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* ── Left: Upload + Controls + Status ── */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <form onSubmit={handleConvert} className="space-y-5">

                  {/* ── File drop zone with gradient border ── */}
                  <div className="relative">
                    <div className={`absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-orange-500 to-amber-500 transition-opacity duration-200 ${isDragging ? "opacity-100" : "opacity-60"}`} />
                    <div
                      className={`relative bg-[#111827]/90 backdrop-blur-xl rounded-2xl cursor-pointer transition-all duration-200 ${isDragging ? "bg-orange-500/5" : ""}`}
                      onDrop={onDrop}
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={ACCEPT}
                        className="hidden"
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFileSelect(f); e.target.value = ""; }}
                      />

                      <AnimatePresence mode="wait">
                        {!file ? (
                          <motion.div
                            key="empty"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="flex flex-col items-center gap-3 py-8 px-4 text-center"
                          >
                            <span className="material-symbols-outlined text-orange-400 text-5xl">
                              {isDragging ? "file_download" : "cloud_upload"}
                            </span>
                            <div>
                              <p className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface">
                                {isDragging ? "Drop your file here" : "Drop video or click to select"}
                              </p>
                              <p className="text-sm text-on-surface-variant mt-1">
                                MP4 · MKV · AVI · MOV · WebM · WMV · FLV · 3GP — up to 500 MB
                              </p>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="file"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="flex items-center gap-4 px-5 py-4"
                          >
                            <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-orange-400 text-xl">movie</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-on-surface truncate text-sm">{file.name}</p>
                              <p className="text-xs text-on-surface-variant mt-0.5">{formatBytes(file.size)}</p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); setError(""); setProgress(0); }}
                              className="text-on-surface-variant hover:text-on-surface transition-colors p-1"
                            >
                              <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-on-surface-variant hover:text-on-surface hover:bg-white/10 transition-all"
                            >
                              Change
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* ── Category tabs: Video / Audio ── */}
                  <div className="grid grid-cols-2 gap-2">
                    {(["video", "audio"] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => switchCategory(cat)}
                        className={`rounded-xl border p-3 flex flex-col items-center gap-1 transition-all ${
                          category === cat
                            ? "border-orange-500/30 bg-orange-500/10 text-orange-400"
                            : "border-white/10 text-on-surface-variant hover:bg-white/5 hover:border-white/20"
                        }`}
                      >
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                          {cat === "video" ? "videocam" : "headphones"}
                        </span>
                        <span className="text-[13px] font-semibold capitalize">{cat}</span>
                      </button>
                    ))}
                  </div>

                  {/* ── Format pills ── */}
                  <div>
                    <p className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest mb-2.5">
                      Output Format
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {currentFormats.map((f) => (
                        <button
                          key={f.value}
                          type="button"
                          onClick={() => setFormat(f.value)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            format === f.value
                              ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/20"
                              : "bg-white/5 text-on-surface-variant hover:bg-white/10 border border-white/10"
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]">{f.icon}</span>
                          {f.label}
                          <span className={`hidden sm:inline text-[10px] opacity-70 ${format === f.value ? "text-white/70" : ""}`}>
                            {f.sub}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* ── Convert button ── */}
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={converting || !file}
                      className="w-full py-3 px-6 rounded-xl text-white font-semibold transition-opacity flex items-center justify-center gap-2 shadow-lg disabled:cursor-not-allowed"
                      style={{
                        background: "linear-gradient(135deg, #f97316, #f59e0b)",
                        boxShadow: file && !converting ? "0 4px 20px rgba(249,115,22,0.35)" : "none",
                        opacity: converting ? 0.7 : 1,
                      }}
                    >
                      {converting ? (
                        <>
                          <span className="material-symbols-outlined animate-spin">progress_activity</span>
                          Converting…
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined">video_settings</span>
                          {file ? `Convert to .${format.toUpperCase()}` : "Select a file to convert"}
                        </>
                      )}
                    </button>
                    {file && (
                      <p className="text-[11px] text-on-surface-variant/60 text-center">
                        {formatBytes(file.size)} · {file.name.slice(0, 40)}{file.name.length > 40 ? "…" : ""}
                      </p>
                    )}
                  </div>
                </form>
              </motion.div>

              {/* ── Error ── */}
              {error && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="glass-panel rounded-2xl p-4 border-l-4 border-destructive"
                >
                  <p className="text-destructive">{error}</p>
                </motion.div>
              )}

              {/* ── Progress ── */}
              {converting && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="glass-panel rounded-2xl p-4 md:p-5 relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20 z-0" />

                  {/* Status + percentage */}
                  <div className="flex items-center justify-between z-10 relative mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                      <span className="text-sm font-medium text-on-surface">{statusMsg || (isAudio ? "Extracting audio…" : "Converting video…")}</span>
                    </div>
                    <span className="text-[13px] font-semibold text-orange-400">{Math.round(displayProgress)}%</span>
                  </div>

                  {/* Time remaining / elapsed */}
                  <div className="z-10 relative mb-3 h-4">
                    {timeRemaining !== null && displayProgress > 3 && displayProgress < 99 ? (
                      <p className="text-[11px] text-on-surface-variant/70">{formatRemaining(timeRemaining)}</p>
                    ) : elapsed > 0 ? (
                      <p className="text-[11px] text-on-surface-variant/50">
                        {elapsed < 60 ? `${elapsed}s elapsed` : `${Math.floor(elapsed / 60)}m ${elapsed % 60}s elapsed`}
                      </p>
                    ) : null}
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden z-10 relative">
                    <motion.div
                      className="h-full rounded-full"
                      style={{
                        background: "linear-gradient(90deg, #f97316, #f59e0b)",
                        boxShadow: "0 0 10px rgba(249,115,22,0.7)",
                      }}
                      animate={{ width: `${displayProgress}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                    />
                  </div>

                  <div className="flex items-center justify-between mt-2 z-10 relative">
                    <p className="text-[11px] text-on-surface-variant truncate max-w-[60%]">
                      {file?.name.slice(0, 40)}{(file?.name.length ?? 0) > 40 ? "…" : ""}
                    </p>
                    {elapsed > 15 && displayProgress < 95 && (
                      <p className="text-[11px] text-on-surface-variant/60 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[11px]">info</span>
                        You can navigate away
                      </p>
                    )}
                  </div>
                </motion.div>
              )}

              {/* ── Success ── */}
              {result && !converting && doneJob && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  className="glass-panel rounded-2xl p-5 md:p-6 border border-green-500/20 relative overflow-hidden"
                >
                  <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-green-500/5 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-green-400 text-xl">check_circle</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface">
                        Conversion complete
                      </h3>
                      <p className="text-sm text-on-surface-variant mt-0.5 truncate">
                        {result.filename} · <span className="text-green-400 font-medium">{formatBytes(result.size)}</span>
                        {file && result.size < file.size && (
                          <span className="ml-2 text-green-400/80 text-xs">
                            ({Math.round((1 - result.size / file.size) * 100)}% smaller)
                          </span>
                        )}
                      </p>
                      {/* Expiry */}
                      <p className={`text-[11px] mt-1 flex items-center gap-1 ${expiresIn < 60 ? "text-amber-400" : "text-on-surface-variant/50"}`}>
                        <span className="material-symbols-outlined text-[11px]">schedule</span>
                        {expiresIn > 0 ? `File expires in ${formatExpiry(expiresIn)}` : "File expired"}
                      </p>
                    </div>
                  </div>
                  {/* Download button */}
                  <a
                    href={`/api/video-converter?jobId=${doneJob.jobId}&action=download`}
                    download={doneJob.filename}
                    className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm text-white transition-opacity hover:opacity-90 active:opacity-80"
                    style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 4px 16px rgba(34,197,94,0.25)" }}
                  >
                    <span className="material-symbols-outlined text-[18px]">download</span>
                    Download {result.filename}
                  </a>
                </motion.div>
              )}

              {/* ── How to use ── */}
              {!result && !converting && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                  className="glass-panel rounded-2xl p-4 md:p-5"
                >
                  <p className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm">info</span>
                    How to use
                  </p>
                  <ul className="space-y-2 text-sm text-on-surface-variant">
                    <li className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-orange-400 text-sm mt-0.5">check_circle</span>
                      <span>Upload a video file (MP4, MKV, AVI, MOV, WebM, WMV, FLV — up to 500 MB).</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-orange-400 text-sm mt-0.5">check_circle</span>
                      <span>Choose <strong className="text-on-surface">Video</strong> to convert format, or <strong className="text-on-surface">Audio</strong> to extract MP3, M4A, FLAC, OGG, or WAV.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-orange-400 text-sm mt-0.5">check_circle</span>
                      <span>Use <strong className="text-on-surface">Advanced Settings</strong> to set quality, resolution, trim clips, or strip audio.</span>
                    </li>
                  </ul>
                </motion.div>
              )}
            </div>

            {/* ── Right: Advanced Settings ── */}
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

                {/* Quality */}
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest">
                    {isAudio ? "Audio Quality" : "Video Quality"}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {QUALITIES.map((q) => (
                      <button
                        key={q.value}
                        onClick={() => setQuality(q.value)}
                        className={`py-3 px-3 rounded-xl border flex flex-col items-start transition-all ${
                          quality === q.value
                            ? "border-primary/50 bg-primary/10 text-primary shadow-[0_0_10px_rgba(208,188,255,0.1)]"
                            : "border-white/10 bg-surface-container/40 text-on-surface-variant hover:border-white/30 hover:text-on-surface"
                        }`}
                      >
                        <span className="text-sm font-semibold">{q.label}</span>
                        <span className="text-[10px] opacity-70">{q.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Resolution (video only) */}
                <div className="flex flex-col gap-3">
                  <label className={`text-[11px] font-semibold uppercase tracking-widest ${isAudio ? "text-on-surface-variant/40" : "text-on-surface-variant"}`}>
                    Resolution
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {RESOLUTIONS.map((r) => (
                      <button
                        key={r.value}
                        onClick={() => !isAudio && format !== "gif" && setResolution(r.value)}
                        disabled={isAudio || format === "gif"}
                        className={`py-3 px-3 rounded-xl border flex flex-col items-start transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          resolution === r.value && !isAudio
                            ? "border-primary/50 bg-primary/10 text-primary shadow-[0_0_10px_rgba(208,188,255,0.1)]"
                            : "border-white/10 bg-surface-container/40 text-on-surface-variant hover:border-white/30 hover:text-on-surface"
                        }`}
                      >
                        <span className="text-sm font-semibold">{r.label}</span>
                        <span className="text-[10px] opacity-70">{r.sub}</span>
                      </button>
                    ))}
                  </div>
                  {(isAudio || format === "gif") && (
                    <p className="text-[11px] text-on-surface-variant/60">Not applicable to {isAudio ? "audio" : "GIF"} output</p>
                  )}
                </div>

                {/* Trim */}
                <div className="flex flex-col gap-3 pt-3 border-t border-white/[0.06]">
                  <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-widest flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[14px]">content_cut</span>
                    Trim Clip
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] text-on-surface-variant/70">Start time</span>
                      <input
                        type="text"
                        value={trimStart}
                        onChange={(e) => setTrimStart(e.target.value)}
                        placeholder="0:00:00"
                        className="w-full bg-surface-container-lowest/50 border border-white/10 rounded-xl px-3 py-2 text-sm text-on-surface placeholder:text-outline-variant/60 outline-none focus:border-secondary/50 transition-all"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] text-on-surface-variant/70">End time</span>
                      <input
                        type="text"
                        value={trimEnd}
                        onChange={(e) => setTrimEnd(e.target.value)}
                        placeholder="0:10:00"
                        className="w-full bg-surface-container-lowest/50 border border-white/10 rounded-xl px-3 py-2 text-sm text-on-surface placeholder:text-outline-variant/60 outline-none focus:border-secondary/50 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Strip audio toggle */}
                <div className="flex flex-col gap-3 pt-3 border-t border-white/[0.06]">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`text-sm font-medium ${isAudio || format === "gif" ? "text-on-surface/40" : "text-on-surface"}`}>
                        Strip Audio Track
                      </p>
                      <p className="text-[11px] text-on-surface-variant">Remove audio from output</p>
                    </div>
                    <button
                      onClick={() => !isAudio && format !== "gif" && setStripAudio(!stripAudio)}
                      disabled={isAudio || format === "gif"}
                      className={`w-11 h-6 rounded-full relative transition-colors duration-200 border disabled:opacity-40 disabled:cursor-not-allowed ${
                        stripAudio && !isAudio ? "bg-secondary/20 border-secondary" : "bg-surface-container-high border-white/10"
                      }`}
                    >
                      <span className={`absolute top-1 w-4 h-4 rounded-full transition-all duration-200 ${
                        stripAudio && !isAudio ? "right-1 bg-secondary shadow-[0_0_8px_rgba(86,220,245,0.8)]" : "left-1 bg-on-surface-variant"
                      }`} />
                    </button>
                  </div>
                </div>

                {/* Summary */}
                <div className="text-[11px] text-on-surface-variant/60 pt-1 border-t border-white/[0.06] space-y-1">
                  <div className="flex justify-between">
                    <span>Format</span>
                    <span className="text-on-surface-variant font-medium">{format.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Quality</span>
                    <span className="text-on-surface-variant font-medium">{QUALITIES.find(q => q.value === quality)?.label}</span>
                  </div>
                  {!isAudio && (
                    <div className="flex justify-between">
                      <span>Resolution</span>
                      <span className="text-on-surface-variant font-medium">{resolution}</span>
                    </div>
                  )}
                  {(trimStart || trimEnd) && (
                    <div className="flex justify-between">
                      <span>Trim</span>
                      <span className="text-on-surface-variant font-medium">{trimStart || "start"} → {trimEnd || "end"}</span>
                    </div>
                  )}
                  {stripAudio && !isAudio && (
                    <div className="flex justify-between">
                      <span>Audio</span>
                      <span className="text-secondary font-medium">Stripped</span>
                    </div>
                  )}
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
