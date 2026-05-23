"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCENT = "#10B981";

const ALLOWED_OUTPUT: Record<string, string[]> = {
  pdf:  ["docx", "odt", "txt"],
  docx: ["pdf", "odt", "doc", "txt"],
  doc:  ["pdf", "docx", "odt", "txt"],
  odt:  ["pdf", "docx", "doc", "txt"],
  txt:  ["pdf", "docx", "odt"],
  xlsx: ["pdf", "ods", "csv"],
  xls:  ["pdf", "xlsx", "ods", "csv"],
  ods:  ["pdf", "xlsx", "csv"],
  csv:  ["pdf", "xlsx", "ods"],
  pptx: ["pdf", "odp"],
  ppt:  ["pdf", "pptx", "odp"],
  odp:  ["pdf", "pptx"],
};

// Formats where fidelity is partially lost
const LOSSY_CONVERSIONS: Record<string, Record<string, string>> = {
  xlsx: { csv: "Formulas and formatting are lost. Only raw cell values are saved." },
  xls:  { csv: "Formulas and formatting are lost. Only raw cell values are saved." },
  ods:  { csv: "Formulas and formatting are lost. Only raw cell values are saved." },
  pdf:  { txt: "Layout and images are discarded. Text extraction may be imperfect." },
  pptx: { odp: "Some transitions and media may not transfer perfectly." },
  ppt:  { odp: "Some transitions and media may not transfer perfectly." },
};

const FORMAT_INFO: Record<string, { label: string; icon: string; sub: string }> = {
  pdf:  { label: "PDF",  icon: "picture_as_pdf",  sub: "Universal" },
  docx: { label: "DOCX", icon: "description",     sub: "Word" },
  doc:  { label: "DOC",  icon: "description",     sub: "Legacy Word" },
  odt:  { label: "ODT",  icon: "article",         sub: "OpenDocument" },
  txt:  { label: "TXT",  icon: "text_snippet",    sub: "Plain text" },
  xlsx: { label: "XLSX", icon: "table_chart",     sub: "Excel" },
  xls:  { label: "XLS",  icon: "table_chart",     sub: "Legacy Excel" },
  ods:  { label: "ODS",  icon: "grid_on",         sub: "OpenDocument" },
  csv:  { label: "CSV",  icon: "dataset",         sub: "Comma-sep" },
  pptx: { label: "PPTX", icon: "slideshow",       sub: "PowerPoint" },
  ppt:  { label: "PPT",  icon: "slideshow",       sub: "Legacy PPT" },
  odp:  { label: "ODP",  icon: "present_to_all",  sub: "OpenDocument" },
};

const PDF_QUALITY_OPTIONS = [
  { id: "standard",   label: "Standard",   sub: "Recommended",    icon: "check_circle" },
  { id: "compressed", label: "Compact",    sub: "Smaller file",   icon: "compress" },
  { id: "archival",   label: "PDF/A",      sub: "Long-term",      icon: "archive" },
] as const;
type PdfQuality = (typeof PDF_QUALITY_OPTIONS)[number]["id"];

const ACCEPT = ".pdf,.docx,.doc,.odt,.txt,.xlsx,.xls,.ods,.csv,.pptx,.ppt,.odp";
const MAX_BATCH = 5;

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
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
  inputName: string;
}

// ─── FileItem ─────────────────────────────────────────────────────────────────

interface FileItem {
  file: File;
  id: string;
  status: "idle" | "converting" | "done" | "error";
  progress: number;
  jobId?: string;
  outFilename?: string;
  doneJob?: DoneJob;
  error?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DocumentConverterPage() {
  useGuestSession();
  const { addActivity } = useActivityStore();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionIdRef = useRef("");

  // Keep session ID in a ref (updated client-side; avoids SSR/hydration mismatch)
  useEffect(() => {
    sessionIdRef.current = localStorage.getItem("guest-session-id") || "";
  }, []);

  // ── Batch mode files
  const [fileItems, setFileItems] = useState<FileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Settings: preferred output format (per-session preference)
  const [preferredFormat, setPreferredFormat] = useState<string>("");
  const [pdfQuality, setPdfQuality] = useState<PdfQuality>("standard");
  const [pageRange, setPageRange] = useState("");
  const [stripMeta, setStripMeta] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // ── Global converting state (any file in progress)
  const converting = fileItems.some((f) => f.status === "converting");

  // ── Restore persisted done-job on mount
  const [globalDoneJob, setGlobalDoneJob] = useState<DoneJob | null>(null);
  const [expiresIn, setExpiresIn] = useState(0);

  useEffect(() => {
    const doneSaved = localStorage.getItem("dc-done-job");
    if (doneSaved) {
      try {
        const parsed: DoneJob = JSON.parse(doneSaved);
        if (parsed.expiresAt > Date.now()) setGlobalDoneJob(parsed);
        else localStorage.removeItem("dc-done-job");
      } catch {}
    }
  }, []);

  // Countdown for saved done-job
  useEffect(() => {
    if (!globalDoneJob) return;
    const update = () => {
      const secs = Math.max(0, Math.floor((globalDoneJob.expiresAt - Date.now()) / 1000));
      setExpiresIn(secs);
      if (secs === 0) { setGlobalDoneJob(null); localStorage.removeItem("dc-done-job"); }
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [globalDoneJob]);

  // Cleanup intervals on unmount
  const pollRefs = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());
  const fakeRefs = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());
  useEffect(() => () => {
    pollRefs.current.forEach((t) => clearInterval(t));
    fakeRefs.current.forEach((t) => clearInterval(t));
  }, []);

  // ── Derive format from the first file (or preferred if valid)
  const firstExt = fileItems[0]?.file.name.split(".").pop()?.toLowerCase() || "";
  const allowedOutputs = firstExt ? (ALLOWED_OUTPUT[firstExt] || []) : [];
  // KEY FIX: format is always valid — no useEffect, no timing bug
  const format = allowedOutputs.includes(preferredFormat) ? preferredFormat : (allowedOutputs[0] || "");

  // Fidelity warning
  const fidelityWarning =
    firstExt && format ? LOSSY_CONVERSIONS[firstExt]?.[format] : undefined;

  // Unsupported if any file has no valid outputs
  const hasUnsupported = fileItems.some((fi) => {
    const ext = fi.file.name.split(".").pop()?.toLowerCase() || "";
    return !ALLOWED_OUTPUT[ext];
  });

  // ── Add files
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles);
    setFileItems((prev) => {
      const combined = [...prev];
      for (const f of arr) {
        if (combined.length >= MAX_BATCH) break;
        if (!combined.find((x) => x.file.name === f.name && x.file.size === f.size)) {
          combined.push({ file: f, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, status: "idle", progress: 0 });
        }
      }
      return combined;
    });
  }, []);

  const removeFile = (id: string) => {
    // Stop any running jobs for this file
    const t = pollRefs.current.get(id);
    if (t) { clearInterval(t); pollRefs.current.delete(id); }
    const tf = fakeRefs.current.get(id);
    if (tf) { clearInterval(tf); fakeRefs.current.delete(id); }
    setFileItems((prev) => prev.filter((f) => f.id !== id));
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  // ── Fake progress per-file
  const startFake = (id: string, onTick: (p: number) => void) => {
    let fake = 0;
    const t = setInterval(() => {
      const inc = fake < 30 ? 2 : fake < 60 ? 1 : fake < 85 ? 0.4 : 0;
      fake = Math.min(90, fake + inc);
      onTick(fake);
    }, 600);
    fakeRefs.current.set(id, t);
  };

  const stopFake = (id: string) => {
    const t = fakeRefs.current.get(id);
    if (t) { clearInterval(t); fakeRefs.current.delete(id); }
  };

  // ── Poll for a single file
  const pollFile = (id: string, jobId: string, outFilename: string, isFirst: boolean) => {
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/document-converter?jobId=${jobId}`, {
          headers: { "x-guest-session-id": sessionIdRef.current },
        });
        if (res.status === 404) {
          clearInterval(t);
          stopFake(id);
          pollRefs.current.delete(id);
          setFileItems((prev) => prev.map((f) =>
            f.id === id ? { ...f, status: "error", error: "Job not found — server may have restarted." } : f
          ));
          return;
        }
        if (!res.ok) return;
        const data = await res.json();

        if (typeof data.progress === "number" && data.progress > 0) {
          setFileItems((prev) => prev.map((f) =>
            f.id === id ? { ...f, progress: Math.max(f.progress, data.progress) } : f
          ));
        }

        if (data.status === "done") {
          clearInterval(t);
          stopFake(id);
          pollRefs.current.delete(id);
          const expiresAt = data.expiresAt || Date.now() + 10 * 60 * 1000;
          const doneJob: DoneJob = {
            jobId, filename: outFilename, size: data.size || 0, expiresAt,
            inputName: fileItems.find((f) => f.id === id)?.file.name || "",
          };
          if (isFirst) {
            localStorage.setItem("dc-done-job", JSON.stringify(doneJob));
            setGlobalDoneJob(doneJob);
          }
          setFileItems((prev) => prev.map((f) =>
            f.id === id ? { ...f, status: "done", progress: 100, doneJob, outFilename } : f
          ));
          // Auto-download
          const a = document.createElement("a");
          a.href = `/api/document-converter?jobId=${jobId}&action=download`;
          a.download = outFilename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } else if (data.status === "error") {
          clearInterval(t);
          stopFake(id);
          pollRefs.current.delete(id);
          setFileItems((prev) => prev.map((f) =>
            f.id === id ? { ...f, status: "error", error: data.error || "Conversion failed" } : f
          ));
        }
      } catch {}
    }, 1200);
    pollRefs.current.set(id, t);
  };

  // ── Convert a single FileItem
  const convertOne = async (fi: FileItem, isFirst: boolean) => {
    const ext = fi.file.name.split(".").pop()?.toLowerCase() || "";
    const allowed = ALLOWED_OUTPUT[ext];
    if (!allowed) return;
    const outFmt = allowed.includes(preferredFormat) ? preferredFormat : allowed[0];

    setFileItems((prev) => prev.map((f) =>
      f.id === fi.id ? { ...f, status: "converting", progress: 0, error: undefined } : f
    ));

    startFake(fi.id, (p) => {
      setFileItems((prev) => prev.map((f) =>
        f.id === fi.id ? { ...f, progress: Math.max(f.progress, p) } : f
      ));
    });

    try {
      const fd = new FormData();
      fd.append("file", fi.file);
      fd.append("format", outFmt);
      if (outFmt === "pdf") fd.append("pdfQuality", pdfQuality);
      if (pageRange && ext === "pdf") fd.append("pageRange", pageRange);
      if (stripMeta) fd.append("stripMeta", "true");

      const res = await fetch("/api/document-converter", {
        method: "POST",
        headers: { "x-guest-session-id": sessionIdRef.current },
        body: fd,
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.code === "MAX_JOBS"
          ? "You already have 3 active jobs in queue. Wait for one to finish before starting another."
          : d.error || `Server error (${res.status})`);
      }

      const { jobId, filename: outFilename } = await res.json();
      setFileItems((prev) => prev.map((f) =>
        f.id === fi.id ? { ...f, jobId, outFilename } : f
      ));

      pollFile(fi.id, jobId, outFilename, isFirst);
      addActivity({
        type: "document-converter",
        label: `Converted: ${fi.file.name.slice(0, 40)} → .${outFmt.toUpperCase()}`,
        tag: outFmt.toUpperCase(),
      });
    } catch (e: any) {
      stopFake(fi.id);
      setFileItems((prev) => prev.map((f) =>
        f.id === fi.id ? { ...f, status: "error", error: e.message || "Conversion failed" } : f
      ));
    }
  };

  // ── Handle convert (batch)
  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    const idleFiles = fileItems.filter((f) => f.status === "idle" || f.status === "error");
    if (!idleFiles.length || !format || converting) return;

    const allowed = await checkUsage("document-converter");
    if (!allowed) return;

    for (let i = 0; i < idleFiles.length; i++) {
      convertOne(idleFiles[i], i === 0);
    }
  };

  const canConvert = fileItems.length > 0 && !!format && !converting && !hasUnsupported;
  const isBatch = fileItems.length > 1;

  // ── Status message per-progress
  const statusMsg = (p: number) => {
    if (p < 10) return "Uploading…";
    if (p < 35) return "Parsing document…";
    if (p < 70) return "Converting…";
    if (p < 90) return "Finalizing…";
    return "Almost done…";
  };

  return (
    <Layout title="Document Converter">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        <div className="max-w-4xl mx-auto relative z-10">

          {/* ── Header ── */}
          <motion.header
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 relative"
              style={{ background: `${ACCENT}18`, border: `1px solid ${ACCENT}30` }}>
              <div className="absolute inset-0 rounded-2xl blur-xl opacity-20" style={{ background: ACCENT }} />
              <span className="material-symbols-outlined text-3xl relative"
                style={{ color: ACCENT, fontVariationSettings: "'FILL' 1" }}>description</span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Document Converter
            </h1>
            <p className="text-on-surface-variant max-w-md mx-auto">
              PDF · DOCX · XLSX · PPTX · ODT — convert any to any, server-side with LibreOffice.
            </p>
            {showBadge && usage && (
              <div className="mt-4 flex justify-center">
                <UsageBadge usage={usage} />
              </div>
            )}
          </motion.header>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-panel rounded-2xl p-5 md:p-6"
          >
            <form onSubmit={handleConvert} className="space-y-5">

              {/* ── Drop zone ── */}
              <div className="relative">
                <div className="absolute inset-[-2px] rounded-[18px] transition-opacity duration-200"
                  style={{
                    background: `linear-gradient(135deg, ${ACCENT}, #059669)`,
                    opacity: isDragging ? 1 : 0.45,
                  }} />
                <div
                  className="relative bg-[#0e1320]/95 backdrop-blur-xl rounded-2xl cursor-pointer"
                  onDrop={onDrop}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPT}
                    multiple
                    className="hidden"
                    onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
                  />

                  {fileItems.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-10 px-4 text-center">
                      <span className="material-symbols-outlined text-5xl" style={{ color: ACCENT }}>
                        {isDragging ? "file_download" : "upload_file"}
                      </span>
                      <div>
                        <p className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface">
                          {isDragging ? "Drop your documents here" : "Drop documents or click to select"}
                        </p>
                        <p className="text-sm text-on-surface-variant mt-1">
                          PDF · DOCX · DOC · ODT · TXT · XLSX · XLS · ODS · CSV · PPTX · PPT · ODP
                        </p>
                        <p className="text-xs text-on-surface-variant/50 mt-1">Up to {MAX_BATCH} files · 50 MB each</p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 space-y-1.5">
                      {fileItems.map((fi) => {
                        const ext = fi.file.name.split(".").pop()?.toLowerCase() || "";
                        const isUnsupported = !ALLOWED_OUTPUT[ext];
                        return (
                          <div key={fi.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.05]">
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                              style={{ background: isUnsupported ? "rgba(239,68,68,0.1)" : `${ACCENT}12`, border: `1px solid ${isUnsupported ? "rgba(239,68,68,0.2)" : `${ACCENT}20`}` }}>
                              <span className="material-symbols-outlined text-base" style={{ color: isUnsupported ? "#f87171" : ACCENT, fontVariationSettings: "'FILL' 1" }}>
                                {FORMAT_INFO[ext]?.icon || "insert_drive_file"}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-on-surface truncate">{fi.file.name}</p>
                              {fi.status === "converting" && (
                                <div className="mt-1 space-y-0.5">
                                  <div className="flex justify-between text-[10px]">
                                    <span className="text-on-surface-variant">{statusMsg(fi.progress)}</span>
                                    <span style={{ color: ACCENT }}>{Math.round(fi.progress)}%</span>
                                  </div>
                                  <div className="h-1 rounded-full bg-white/5 overflow-hidden">
                                    <motion.div className="h-full rounded-full"
                                      style={{ background: `linear-gradient(90deg, ${ACCENT}, #059669)` }}
                                      animate={{ width: `${fi.progress}%` }}
                                      transition={{ duration: 0.5, ease: "easeOut" }}
                                    />
                                  </div>
                                </div>
                              )}
                              {fi.status === "done" && (
                                <p className="text-[10px] mt-0.5" style={{ color: ACCENT }}>
                                  Done · {formatBytes(fi.doneJob?.size || 0)}
                                </p>
                              )}
                              {fi.status === "error" && (
                                <p className="text-[10px] mt-0.5 text-red-400 truncate">{fi.error}</p>
                              )}
                              {fi.status === "idle" && (
                                <p className="text-[10px] mt-0.5 text-on-surface-variant/40">
                                  {formatBytes(fi.file.size)} {isUnsupported ? "· Unsupported format" : ""}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {fi.status === "done" && fi.doneJob && (
                                <a
                                  href={`/api/document-converter?jobId=${fi.doneJob.jobId}&action=download`}
                                  download={fi.outFilename}
                                  onClick={(e) => e.stopPropagation()}
                                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                                  style={{ background: `${ACCENT}15`, border: `1px solid ${ACCENT}30`, color: ACCENT }}
                                >
                                  <span className="material-symbols-outlined text-[13px]">download</span>
                                  Save
                                </a>
                              )}
                              {fi.status !== "converting" && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); removeFile(fi.id); }}
                                  className="p-1 text-on-surface-variant/40 hover:text-on-surface-variant transition-colors"
                                >
                                  <span className="material-symbols-outlined text-[16px]">close</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Add more files button */}
                      {fileItems.length < MAX_BATCH && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-dashed border-white/10 text-xs text-on-surface-variant/40 hover:text-on-surface-variant/60 hover:border-white/20 transition-all"
                        >
                          <span className="material-symbols-outlined text-[14px]">add</span>
                          Add more ({fileItems.length}/{MAX_BATCH})
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Output format selector ── */}
              <AnimatePresence>
                {fileItems.length > 0 && allowedOutputs.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant/40">
                        Convert to
                      </label>
                      {isBatch && (
                        <span className="text-[10px] text-on-surface-variant/40">Applied to all files</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {allowedOutputs.map((fmt) => {
                        const info = FORMAT_INFO[fmt];
                        const active = format === fmt;
                        return (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setPreferredFormat(fmt)}
                            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-medium transition-all duration-150"
                            style={active ? {
                              background: `${ACCENT}18`,
                              borderColor: `${ACCENT}55`,
                              color: ACCENT,
                            } : {
                              background: "rgba(255,255,255,0.03)",
                              borderColor: "rgba(255,255,255,0.07)",
                              color: "var(--color-on-surface-variant)",
                            }}
                          >
                            <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                              {info?.icon || "description"}
                            </span>
                            <span>{info?.label || fmt.toUpperCase()}</span>
                            {info?.sub && (
                              <span className="text-[10px] opacity-40 hidden sm:inline">{info.sub}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── PDF quality (when output is pdf) ── */}
              <AnimatePresence>
                {format === "pdf" && fileItems.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant/40 mb-2.5">
                      PDF Quality
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {PDF_QUALITY_OPTIONS.map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setPdfQuality(q.id)}
                          className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border text-center transition-all duration-150"
                          style={pdfQuality === q.id ? {
                            background: `${ACCENT}14`,
                            borderColor: `${ACCENT}45`,
                            color: ACCENT,
                          } : {
                            background: "rgba(255,255,255,0.02)",
                            borderColor: "rgba(255,255,255,0.06)",
                            color: "var(--color-on-surface-variant)",
                          }}
                        >
                          <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{q.icon}</span>
                          <span className="text-xs font-semibold">{q.label}</span>
                          <span className="text-[9px] opacity-50">{q.sub}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Page range (when input is pdf) ── */}
              <AnimatePresence>
                {firstExt === "pdf" && fileItems.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-3"
                  >
                    <span className="material-symbols-outlined text-[18px] text-on-surface-variant/40 shrink-0">
                      menu_book
                    </span>
                    <div className="flex-1">
                      <label className="block text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant/40 mb-1">
                        Page Range (optional)
                      </label>
                      <input
                        type="text"
                        value={pageRange}
                        onChange={(e) => setPageRange(e.target.value)}
                        placeholder="e.g. 1-5 or 2,4,6"
                        className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-on-surface placeholder:text-on-surface-variant/30 focus:outline-none focus:border-emerald-500/40"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Advanced options toggle ── */}
              <AnimatePresence>
                {fileItems.length > 0 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button
                      type="button"
                      onClick={() => setShowAdvanced((v) => !v)}
                      className="flex items-center gap-1.5 text-xs text-on-surface-variant/40 hover:text-on-surface-variant/60 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {showAdvanced ? "expand_less" : "tune"}
                      </span>
                      {showAdvanced ? "Hide options" : "Advanced options"}
                    </button>

                    <AnimatePresence>
                      {showAdvanced && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                          className="mt-3 pl-5 space-y-2"
                        >
                          <label className="flex items-center gap-2.5 cursor-pointer group">
                            <div
                              className="w-9 h-5 rounded-full flex items-center transition-all duration-200 px-0.5"
                              style={{ background: stripMeta ? ACCENT : "rgba(255,255,255,0.08)" }}
                              onClick={() => setStripMeta((v) => !v)}
                            >
                              <motion.div
                                className="w-4 h-4 rounded-full bg-white shadow"
                                animate={{ x: stripMeta ? 16 : 0 }}
                                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                              />
                            </div>
                            <div>
                              <p className="text-xs font-medium text-on-surface">Strip metadata</p>
                              <p className="text-[10px] text-on-surface-variant/40">Remove author, title, and custom properties</p>
                            </div>
                          </label>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Fidelity warning ── */}
              <AnimatePresence>
                {fidelityWarning && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-amber-500/8 border border-amber-500/20 text-amber-400 text-xs"
                  >
                    <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">info</span>
                    <span>{fidelityWarning}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Unsupported format warning ── */}
              <AnimatePresence>
                {hasUnsupported && (
                  <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-red-500/8 border border-red-500/20 text-red-400 text-xs"
                  >
                    <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">warning</span>
                    <span>One or more files have unsupported formats. Remove them to continue.</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Convert button ── */}
              <button
                type="submit"
                disabled={!canConvert}
                className="w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-35 disabled:cursor-not-allowed"
                style={canConvert ? {
                  background: `linear-gradient(135deg, ${ACCENT}, #059669)`,
                  color: "#fff",
                  boxShadow: `0 0 28px -8px ${ACCENT}70`,
                } : {
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  color: "rgba(255,255,255,0.3)",
                }}
              >
                {converting ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Converting{isBatch ? ` ${fileItems.filter(f=>f.status==="converting").length} file(s)` : ""}…
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>transform</span>
                    {fileItems.length === 0
                      ? "Select a file to convert"
                      : isBatch
                      ? `Convert ${fileItems.filter(f=>f.status==="idle"||f.status==="error").length} file(s) → ${format.toUpperCase()}`
                      : `Convert to ${format.toUpperCase()}`}
                  </>
                )}
              </button>

            </form>
          </motion.div>

          {/* ── Persisted done-job (single file from previous session) ── */}
          <AnimatePresence>
            {globalDoneJob && !fileItems.some(f => f.doneJob?.jobId === globalDoneJob.jobId) && (
              <motion.div
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="mt-4 flex items-center gap-4 px-4 py-3.5 rounded-2xl border glass-panel"
                style={{ borderColor: `${ACCENT}25` }}
              >
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: `${ACCENT}15`, border: `1px solid ${ACCENT}25` }}>
                  <span className="material-symbols-outlined text-base" style={{ color: ACCENT, fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-on-surface truncate">{globalDoneJob.filename}</p>
                  <p className="text-xs text-on-surface-variant/50 mt-0.5">
                    {formatBytes(globalDoneJob.size)} · Expires {formatExpiry(expiresIn)}
                  </p>
                </div>
                <a
                  href={`/api/document-converter?jobId=${globalDoneJob.jobId}&action=download`}
                  download={globalDoneJob.filename}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0"
                  style={{ background: `${ACCENT}15`, border: `1px solid ${ACCENT}35`, color: ACCENT }}
                >
                  <span className="material-symbols-outlined text-[14px]">download</span>
                  Download
                </a>
                <button
                  onClick={() => { setGlobalDoneJob(null); localStorage.removeItem("dc-done-job"); }}
                  className="p-1 text-on-surface-variant/30 hover:text-on-surface-variant/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Info cards ── */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6"
          >
            {[
              { icon: "security",    title: "Server-side",     body: "Files are processed on VPS and deleted immediately after download." },
              { icon: "speed",       title: "Fast",            body: "LibreOffice converts most documents in under 10 seconds." },
              { icon: "folder_copy", title: "Batch ready",     body: `Upload up to ${MAX_BATCH} files and convert them all at once.` },
            ].map((card) => (
              <div key={card.title} className="glass-panel rounded-xl p-4">
                <span className="material-symbols-outlined text-xl mb-2 block"
                  style={{ color: ACCENT, fontVariationSettings: "'FILL' 1" }}>{card.icon}</span>
                <p className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface text-sm mb-1">{card.title}</p>
                <p className="text-xs text-on-surface-variant leading-relaxed">{card.body}</p>
              </div>
            ))}
          </motion.div>

        </div>
      </div>
      {showModal && <UsageLimitModal onClose={() => setShowModal(false)} />}
    </Layout>
  );
}
