"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

const ACCEPT = "audio/*,video/*,.mp3,.mp4,.wav,.flac,.m4a,.ogg,.aac,.wma,.opus";

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatExpiry(secs: number) {
  if (secs <= 0) return "Expired";
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `0:${String(s).padStart(2, "0")}`;
}

function getStatusMessage(progress: number): string {
  if (progress <= 10) return "Loading audio file...";
  if (progress <= 30) return "Analyzing audio tracks...";
  if (progress <= 70) return "Separating vocals from instruments...";
  if (progress <= 85) return "Encoding stems...";
  return "Almost done...";
}

interface DoneJob {
  jobId: string;
  expiresAt: number;
  hasVocals: boolean;
  hasNoVocals: boolean;
}

export default function VocalRemoverPage() {
  useGuestSession();
  const { addActivity } = useActivityStore();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId =
    typeof window !== "undefined"
      ? localStorage.getItem("guest-session-id") || ""
      : "";

  // File
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Job state
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [doneJob, setDoneJob] = useState<DoneJob | null>(null);
  const [expiresIn, setExpiresIn] = useState<number | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeJobRef = useRef<string | null>(null);
  const isReturningRef = useRef(false);

  // On mount: restore completed or in-progress job
  useEffect(() => {
    // Check for completed job first
    const doneSaved =
      typeof window !== "undefined" ? localStorage.getItem("vr-done-job") : null;
    if (doneSaved) {
      try {
        const parsed: DoneJob = JSON.parse(doneSaved);
        if (parsed.expiresAt > Date.now()) {
          setDoneJob(parsed);
          setJobId(parsed.jobId);
          setJobStatus("done");
          setProgress(100);
          return;
        } else {
          localStorage.removeItem("vr-done-job");
        }
      } catch {}
    }

    // Check for in-progress job
    const activeSaved =
      typeof window !== "undefined" ? localStorage.getItem("vr-active-job") : null;
    if (!activeSaved) return;
    try {
      const { jobId: savedJobId } = JSON.parse(activeSaved);
      if (!savedJobId) return;
      activeJobRef.current = savedJobId;
      isReturningRef.current = true;
      setJobId(savedJobId);
      setJobStatus("processing");
      setProgress(0);
      resumePolling(savedJobId);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // Expiry countdown
  useEffect(() => {
    if (!doneJob) return;
    const update = () => {
      const remaining = Math.max(0, Math.floor((doneJob.expiresAt - Date.now()) / 1000));
      setExpiresIn(remaining);
      if (remaining === 0) {
        setDoneJob(null);
        setJobStatus("idle");
        setJobId(null);
        localStorage.removeItem("vr-done-job");
      }
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [doneJob]);

  const resumePolling = (id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/vocal-remover?jobId=${id}`, {
          headers: { "x-guest-session-id": sessionId },
        });
        if (res.status === 404) {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          localStorage.removeItem("vr-active-job");
          setError("Job not found — the server may have restarted. Please try again.");
          setJobStatus("error");
          return;
        }
        if (!res.ok) return;
        const data = await res.json();

        if (typeof data.progress === "number") {
          setProgress(data.progress);
        }

        if (data.status === "done") {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          localStorage.removeItem("vr-active-job");
          const expiresAt = Date.now() + (data.expiresIn ?? 600) * 1000;
          const doneJobData: DoneJob = {
            jobId: id,
            expiresAt,
            hasVocals: data.hasVocals,
            hasNoVocals: data.hasNoVocals,
          };
          localStorage.setItem("vr-done-job", JSON.stringify(doneJobData));
          setProgress(100);
          setDoneJob(doneJobData);
          setJobStatus("done");
        } else if (data.status === "error") {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          localStorage.removeItem("vr-active-job");
          setError(data.error || "Separation failed");
          setJobStatus("error");
        }
      } catch {}
    }, 3000);
  };

  const onFileSelect = useCallback((f: File) => {
    setFile(f);
    setError("");
    setProgress(0);
    setJobStatus("idle");
    setJobId(null);
    setDoneJob(null);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files[0];
      if (f) onFileSelect(f);
    },
    [onFileSelect]
  );

  const handleSeparate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || jobStatus === "processing") return;

    const allowed = await checkUsage("vocal-remover");
    if (!allowed) return;

    setJobStatus("processing");
    setError("");
    setProgress(0);
    setDoneJob(null);
    setJobId(null);
    isReturningRef.current = false;
    localStorage.removeItem("vr-done-job");

    try {
      const fd = new FormData();
      fd.append("file", file);

      const startRes = await fetch("/api/vocal-remover", {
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

      const { jobId: newJobId } = await startRes.json();
      setJobId(newJobId);
      activeJobRef.current = newJobId;
      localStorage.setItem("vr-active-job", JSON.stringify({ jobId: newJobId }));

      resumePolling(newJobId);

      addActivity({
        type: "vocal-remover",
        label: `Vocal removal: ${(file?.name || "audio").slice(0, 40)}`,
        tag: "Stems",
      });
    } catch (err: any) {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      setError(err.message || "Failed to start separation");
      setJobStatus("error");
    }
  };

  const handleReset = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setFile(null);
    setJobId(null);
    setJobStatus("idle");
    setProgress(0);
    setError("");
    setDoneJob(null);
    setExpiresIn(null);
    localStorage.removeItem("vr-active-job");
    localStorage.removeItem("vr-done-job");
  };

  const isLoading = jobStatus === "processing";
  const isDone = jobStatus === "done";

  return (
    <Layout title="Vocal Remover">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        <div className="max-w-6xl mx-auto relative z-10">

          {/* Page Header */}
          <motion.header
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/20 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-emerald-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-emerald-400 text-3xl relative">
                music_off
              </span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Vocal Remover
            </h1>
            <p className="text-on-surface-variant max-w-md mx-auto">
              Separate vocals from instrumentals using AI. Perfect for karaoke, remixes, and music production.
            </p>
          </motion.header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Left: Upload + Action */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <form onSubmit={handleSeparate} className="space-y-5">

                  {/* Drag & drop zone */}
                  <div className="relative">
                    <div
                      className={`absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-emerald-500 to-emerald-400 transition-opacity duration-200 ${
                        isDragging ? "opacity-100" : "opacity-60"
                      }`}
                    />
                    <div
                      className={`relative bg-[#111827]/90 backdrop-blur-xl rounded-2xl cursor-pointer transition-all duration-200 ${
                        isDragging ? "bg-emerald-500/5" : ""
                      }`}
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
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onFileSelect(f);
                          e.target.value = "";
                        }}
                      />

                      <AnimatePresence mode="wait">
                        {!file ? (
                          <motion.div
                            key="empty"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center gap-3 py-8 px-4 text-center"
                          >
                            <span className="material-symbols-outlined text-emerald-400 text-5xl">
                              {isDragging ? "file_download" : "cloud_upload"}
                            </span>
                            <div>
                              <p className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface">
                                {isDragging ? "Drop your audio here" : "Drop audio or click to select"}
                              </p>
                              <p className="text-sm text-on-surface-variant mt-1">
                                MP3 · MP4 · WAV · FLAC · M4A — up to 100 MB
                              </p>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="file"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex items-center gap-4 px-5 py-4"
                          >
                            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-emerald-400 text-xl">
                                audio_file
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-on-surface truncate text-sm">
                                {file.name}
                              </p>
                              <p className="text-xs text-on-surface-variant mt-0.5">
                                {formatBytes(file.size)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFile(null);
                                setError("");
                                setProgress(0);
                                setJobStatus("idle");
                              }}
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

                  {/* Info card when no file selected */}
                  <AnimatePresence>
                    {!file && (
                      <motion.div
                        key="info"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="flex items-center gap-4 px-4 py-3 rounded-xl bg-emerald-500/5 border border-emerald-500/15"
                      >
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-emerald-400 text-base">
                            music_off
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-on-surface">Up to 100 MB</p>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            MP3, MP4, WAV, FLAC, M4A
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Start Separation button */}
                  <button
                    type="submit"
                    disabled={!file || isLoading}
                    className="w-full py-3 px-6 rounded-xl text-white font-semibold transition-opacity flex items-center justify-center gap-2 shadow-lg disabled:cursor-not-allowed"
                    style={{
                      background: "linear-gradient(135deg, #10B981, #059669)",
                      boxShadow:
                        file && !isLoading
                          ? "0 4px 20px rgba(16,185,129,0.35)"
                          : "none",
                      opacity: isLoading ? 0.7 : 1,
                    }}
                  >
                    {isLoading ? (
                      <>
                        <span className="material-symbols-outlined animate-spin">
                          progress_activity
                        </span>
                        Separating…
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined">music_off</span>
                        {file ? "Start Separation" : "Select an audio file"}
                      </>
                    )}
                  </button>
                </form>
              </motion.div>

              {/* Error */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="glass-panel rounded-2xl p-4 border-l-4 border-destructive"
                  >
                    <div className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-destructive text-xl shrink-0 mt-0.5">
                        error
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-destructive text-sm">{error}</p>
                        <button
                          onClick={handleReset}
                          className="mt-2 text-xs text-on-surface-variant hover:text-on-surface underline"
                        >
                          Try again
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right: Progress / Results */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="lg:col-span-7"
            >
              <div className="glass-panel rounded-2xl p-5 md:p-6 h-full min-h-[320px] flex flex-col">

                <AnimatePresence mode="wait">

                  {/* Idle / empty state */}
                  {jobStatus === "idle" && !error && (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex-1 flex flex-col items-center justify-center gap-4 text-center py-8"
                    >
                      {/* Orbital animation */}
                      <div className="relative w-24 h-24 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border border-emerald-500/20 animate-[spin_8s_linear_infinite]" />
                        <div className="absolute inset-3 rounded-full border border-emerald-500/10 animate-[spin_5s_linear_infinite_reverse]" />
                        <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                          <span className="material-symbols-outlined text-emerald-400 text-2xl">
                            graphic_eq
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface">
                          Upload audio above to begin
                        </p>
                        <p className="text-sm text-on-surface-variant mt-1">
                          AI will separate vocals and instrumentals into two tracks
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Processing state */}
                  {jobStatus === "processing" && (
                    <motion.div
                      key="processing"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex-1 flex flex-col justify-center gap-5"
                    >
                      <div className="text-center">
                        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                          <span className="material-symbols-outlined text-emerald-400 text-3xl animate-pulse">
                            graphic_eq
                          </span>
                        </div>
                        <p className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface text-lg">
                          Separating Stems
                        </p>
                        <p className="text-sm text-on-surface-variant mt-1">
                          {getStatusMessage(progress)}
                        </p>
                      </div>

                      {/* Progress bar */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-sm font-medium text-on-surface">Processing</span>
                          </div>
                          <span className="text-[13px] font-semibold text-emerald-400">
                            {Math.round(progress)}%
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-surface-container-highest rounded-full overflow-hidden">
                          <motion.div
                            className="h-full rounded-full"
                            style={{
                              background: "linear-gradient(90deg, #10B981, #34D399)",
                              boxShadow: "0 0 10px rgba(16,185,129,0.6)",
                            }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                          />
                        </div>
                      </div>

                      <p className="text-[11px] text-on-surface-variant/60 text-center flex items-center justify-center gap-1">
                        <span className="material-symbols-outlined text-[11px]">info</span>
                        Takes 2–8 min depending on file length — you can navigate away safely
                      </p>
                    </motion.div>
                  )}

                  {/* Done state */}
                  {jobStatus === "done" && doneJob && (
                    <motion.div
                      key="done"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex-1 flex flex-col gap-5"
                    >
                      {/* Header */}
                      <div className="flex items-center gap-3 pb-4 border-b border-white/[0.06]">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-emerald-400 text-xl">
                            check_circle
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface">
                            Separation complete!
                          </h3>
                          <p className="text-sm text-on-surface-variant mt-0.5">
                            Two tracks are ready for download
                          </p>
                        </div>
                        {expiresIn !== null && (
                          <p
                            className={`text-[11px] flex items-center gap-1 shrink-0 ${
                              expiresIn < 120 ? "text-amber-400" : "text-on-surface-variant/50"
                            }`}
                          >
                            <span className="material-symbols-outlined text-[11px]">schedule</span>
                            {expiresIn > 0
                              ? `Files expire in ${formatExpiry(expiresIn)}`
                              : "Files expired"}
                          </p>
                        )}
                      </div>

                      {/* Download cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">

                        {/* Vocals card */}
                        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 flex flex-col gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0">
                              <span
                                className="material-symbols-outlined text-emerald-400 text-xl"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                mic
                              </span>
                            </div>
                            <div>
                              <p className="font-semibold text-on-surface">Vocals</p>
                              <p className="text-xs text-on-surface-variant">Clean vocals track</p>
                            </div>
                          </div>
                          {doneJob.hasVocals ? (
                            <a
                              href={`/api/vocal-remover?jobId=${doneJob.jobId}&download=vocals`}
                              download="vocals.mp3"
                              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm text-white transition-opacity hover:opacity-90 active:opacity-80"
                              style={{
                                background: "linear-gradient(135deg, #10B981, #059669)",
                                boxShadow: "0 4px 14px rgba(16,185,129,0.3)",
                              }}
                            >
                              <span className="material-symbols-outlined text-[16px]">download</span>
                              Download vocals.mp3
                            </a>
                          ) : (
                            <p className="text-xs text-on-surface-variant/60 text-center">
                              Vocals track not available
                            </p>
                          )}
                        </div>

                        {/* Instrumental card */}
                        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 flex flex-col gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0">
                              <span
                                className="material-symbols-outlined text-emerald-400 text-xl"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                music_note
                              </span>
                            </div>
                            <div>
                              <p className="font-semibold text-on-surface">Instrumental</p>
                              <p className="text-xs text-on-surface-variant">Music without vocals</p>
                            </div>
                          </div>
                          {doneJob.hasNoVocals ? (
                            <a
                              href={`/api/vocal-remover?jobId=${doneJob.jobId}&download=no_vocals`}
                              download="instrumental.mp3"
                              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm text-white transition-opacity hover:opacity-90 active:opacity-80"
                              style={{
                                background: "linear-gradient(135deg, #10B981, #059669)",
                                boxShadow: "0 4px 14px rgba(16,185,129,0.3)",
                              }}
                            >
                              <span className="material-symbols-outlined text-[16px]">download</span>
                              Download instrumental.mp3
                            </a>
                          ) : (
                            <p className="text-xs text-on-surface-variant/60 text-center">
                              Instrumental track not available
                            </p>
                          )}
                        </div>
                      </div>

                      {/* New separation button */}
                      <button
                        onClick={handleReset}
                        className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-on-surface-variant border border-white/10 hover:bg-white/5 hover:text-on-surface transition-all flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                        Separate another track
                      </button>
                    </motion.div>
                  )}

                </AnimatePresence>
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
