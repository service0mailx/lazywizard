"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "../components/Layout";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { useActivityStore } from "../hooks/useActivityStore";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

type Tab = "compress" | "resize" | "crop";
type OutputFormat = "image/jpeg" | "image/png" | "image/webp";

const FORMAT_LABELS: Record<OutputFormat, string> = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
};
const FORMAT_EXT: Record<OutputFormat, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

interface ProcessOptions {
  targetW: number;
  targetH: number;
  format: OutputFormat;
  quality: number;
  crop?: { sx: number; sy: number; sw: number; sh: number };
}

interface ProcessResult {
  url: string;    // blob URL
  size: number;   // bytes
}

// ─── Processing engine ────────────────────────────────────────────────────────

function supportsOffscreenCanvas(): boolean {
  return typeof OffscreenCanvas !== "undefined";
}

function processViaWorker(file: File, options: ProcessOptions): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker("/workers/image.worker.js");
    const timer = setTimeout(() => {
      worker.terminate();
      reject(new Error("Worker timed out"));
    }, 60_000);

    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      if (e.data.error) return reject(new Error(e.data.error));
      const url = URL.createObjectURL(e.data.blob);
      resolve({ url, size: e.data.size });
    };
    worker.onerror = (e) => {
      clearTimeout(timer);
      worker.terminate();
      reject(new Error(e.message));
    };

    // File is a Blob subtype — safe to send (copied, not transferred)
    worker.postMessage({ file, options });
  });
}

function processOnMainThread(file: File, options: ProcessOptions): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    // yield to event loop first so spinner renders before we block
    setTimeout(() => {
      try {
        const img = new window.Image();
        const srcUrl = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(srcUrl);
          const canvas = document.createElement("canvas");
          canvas.width = options.targetW;
          canvas.height = options.targetH;
          const ctx = canvas.getContext("2d")!;
          if (options.crop) {
            const c = options.crop;
            ctx.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, options.targetW, options.targetH);
          } else {
            ctx.drawImage(img, 0, 0, options.targetW, options.targetH);
          }
          canvas.toBlob(
            (blob) => {
              if (!blob) return reject(new Error("Canvas toBlob failed"));
              resolve({ url: URL.createObjectURL(blob), size: blob.size });
            },
            options.format,
            options.quality
          );
        };
        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = srcUrl;
      } catch (err) {
        reject(err);
      }
    }, 10);
  });
}

async function processImage(file: File, options: ProcessOptions): Promise<ProcessResult> {
  if (typeof Worker !== "undefined" && supportsOffscreenCanvas()) {
    return processViaWorker(file, options);
  }
  return processOnMainThread(file, options);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function centerCropParams(imgW: number, imgH: number, tw: number, th: number) {
  const imgRatio = imgW / imgH;
  const targetRatio = tw / th;
  let sw: number, sh: number, sx: number, sy: number;
  if (imgRatio > targetRatio) {
    sh = imgH; sw = imgH * targetRatio; sy = 0; sx = (imgW - sw) / 2;
  } else {
    sw = imgW; sh = imgW / targetRatio; sx = 0; sy = (imgH - sh) / 2;
  }
  return { sx, sy, sw, sh };
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── Shared sub-components ────────────────────────────────────────────────────

function UploadArea({ onFile, label = "Drop image here or click to upload" }: { onFile: (f: File) => void; label?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault(); setDragging(false);
        const f = e.dataTransfer.files[0];
        if (f?.type.startsWith("image/")) onFile(f);
      }}
      onClick={() => inputRef.current?.click()}
      className={`flex flex-col items-center justify-center gap-3 p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
        dragging ? "border-primary/60 bg-primary/5" : "border-white/10 hover:border-primary/30 hover:bg-primary/[0.03]"
      }`}
    >
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
      <span className="material-symbols-outlined text-[40px] text-on-surface-variant/40">upload_file</span>
      <div className="text-center">
        <p className="text-sm font-medium text-on-surface-variant">{label}</p>
        <p className="text-xs text-on-surface-variant/50 mt-1">PNG, JPEG, WebP supported</p>
      </div>
    </div>
  );
}

function ResultCard({ url, outputSize, originalSize, format, label, onReset }: {
  url: string; outputSize: number; originalSize: number;
  format: OutputFormat; label?: string; onReset: () => void;
}) {
  const saved = originalSize - outputSize;
  const savedPct = originalSize > 0 ? Math.round((saved / originalSize) * 100) : 0;

  const handleDownload = () => {
    const a = document.createElement("a");
    a.href = url;
    a.download = `lazywizard-image.${FORMAT_EXT[format]}`;
    a.click();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="glass-panel rounded-2xl overflow-hidden border border-white/[0.06]">
      <div className="bg-surface-container-low/40">
        <img src={url} alt="Output" className="w-full max-h-72 object-contain" />
      </div>
      <div className="p-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 text-sm flex-wrap">
          {label && <span className="text-on-surface-variant text-xs">{label}</span>}
          <span className="text-on-surface-variant text-xs">
            <span className="text-on-surface font-semibold">{formatBytes(outputSize)}</span> output
          </span>
          {saved > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
              -{savedPct}% saved
            </span>
          )}
          {saved < 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
              +{Math.abs(savedPct)}% larger
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onReset}
            className="px-3 py-1.5 text-xs rounded-lg border border-white/10 text-on-surface-variant hover:bg-white/[0.04] transition-colors">
            New Image
          </button>
          <button onClick={handleDownload}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:shadow-[0_0_12px_rgba(208,188,255,0.4)] transition-all active:scale-95">
            <span className="material-symbols-outlined text-[16px]">download</span>
            Download
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function ProcessingSpinner({ label }: { label: string }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="glass-panel rounded-2xl p-10 flex flex-col items-center gap-4 border border-white/[0.06]">
      <span className="material-symbols-outlined animate-spin text-primary text-[40px]">progress_activity</span>
      <div className="text-center">
        <p className="text-sm font-semibold text-on-surface">{label}</p>
        <p className="text-xs text-on-surface-variant mt-1">Processing in background — UI stays responsive</p>
      </div>
    </motion.div>
  );
}

function ErrorMsg({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="glass-panel rounded-2xl p-4 border-l-4 border-destructive flex items-start gap-3">
      <span className="material-symbols-outlined text-destructive text-[20px] shrink-0">error</span>
      <div className="flex-1">
        <p className="text-sm text-destructive font-medium">{message}</p>
      </div>
      <button onClick={onDismiss} className="text-on-surface-variant hover:text-on-surface">
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </motion.div>
  );
}

// ─── FORMAT SELECTOR (shared) ─────────────────────────────────────────────────

function FormatSelector({ value, onChange }: { value: OutputFormat; onChange: (f: OutputFormat) => void }) {
  return (
    <div>
      <p className="text-[11px] font-bold text-on-surface-variant/50 uppercase tracking-widest mb-3">Output Format</p>
      <div className="grid grid-cols-3 gap-2">
        {(["image/jpeg", "image/png", "image/webp"] as OutputFormat[]).map((f) => (
          <button key={f} onClick={() => onChange(f)}
            className={`py-2 rounded-xl text-xs font-semibold transition-all ${
              value === f
                ? "bg-primary/20 border border-primary/40 text-primary"
                : "bg-surface-container border border-white/[0.06] text-on-surface-variant hover:border-white/20"
            }`}>
            {FORMAT_LABELS[f]}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── COMPRESS TAB ─────────────────────────────────────────────────────────────

function CompressTab() {
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const { addActivity } = useActivityStore();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";
  const [srcFile, setSrcFile] = useState<File | null>(null);
  const [srcUrl, setSrcUrl] = useState("");
  const [quality, setQuality] = useState(80);
  const [format, setFormat] = useState<OutputFormat>("image/jpeg");
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const prevBlobUrl = useRef<string>("");

  const loadFile = (file: File) => {
    if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
    setSrcFile(file);
    setSrcUrl(URL.createObjectURL(file));
    setResult(null);
    setError("");
  };

  const handleCompress = async () => {
    if (!srcFile) return;
    const allowed = await checkUsage("image-tools");
    if (!allowed) return;
    setProcessing(true);
    setError("");
    const srcBlobUrl = URL.createObjectURL(srcFile);
    const img = new window.Image();
    img.onload = async () => {
      URL.revokeObjectURL(srcBlobUrl);
      try {
        const r = await processImage(srcFile, {
          targetW: img.naturalWidth,
          targetH: img.naturalHeight,
          format,
          quality: quality / 100,
        });
        if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
        prevBlobUrl.current = r.url;
        setResult(r);
        setProcessing(false);
        fetch("/api/image-tools", { method: "POST", headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId }, body: JSON.stringify({ label: `Compressed: ${srcFile!.name.slice(0, 40)}` }) }).catch(() => {});
        addActivity({ type: "image-tools", label: `Compressed: ${srcFile!.name.slice(0, 40)}`, tag: "Compress" });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
        setProcessing(false);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(srcBlobUrl); setError("Failed to read image dimensions"); setProcessing(false); };
    img.src = srcBlobUrl;
  };

  const reset = () => {
    if (srcUrl) URL.revokeObjectURL(srcUrl);
    if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
    setSrcFile(null); setSrcUrl(""); setResult(null); setError("");
  };

  return (
    <div className="space-y-5">
      {error && <ErrorMsg message={error} onDismiss={() => setError("")} />}
      {!srcFile && <UploadArea onFile={loadFile} label="Drop image to compress" />}

      {srcFile && !result && !processing && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          <div className="glass-panel rounded-2xl overflow-hidden border border-white/[0.06]">
            <div className="bg-surface-container-low/40">
              <img src={srcUrl} alt="Source" className="w-full max-h-56 object-contain" />
            </div>
            <div className="p-4 flex items-center justify-between text-sm">
              <span className="text-on-surface-variant">
                Original: <span className="text-on-surface font-semibold">{formatBytes(srcFile.size)}</span>
              </span>
              <button onClick={reset} className="text-xs text-on-surface-variant hover:text-on-surface transition-colors">
                Change image
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 border border-white/[0.06] space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11px] font-bold text-on-surface-variant/50 uppercase tracking-widest">Quality</p>
                <span className="text-sm font-bold text-primary">{quality}%</span>
              </div>
              <input type="range" min={1} max={100} value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-primary h-1.5 rounded-full cursor-pointer" />
              <div className="flex justify-between text-[10px] text-on-surface-variant/40 mt-1.5">
                <span>Smaller file</span>
                <span>Higher quality</span>
              </div>
            </div>

            <FormatSelector value={format} onChange={setFormat} />

            <button onClick={handleCompress}
              className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95 flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[18px]">compress</span>
              Compress Image
            </button>
          </div>
        </motion.div>
      )}

      {processing && <ProcessingSpinner label="Compressing image…" />}

      {result && (
        <ResultCard url={result.url} outputSize={result.size}
          originalSize={srcFile?.size ?? 0} format={format} onReset={reset} />
      )}
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
}

// ─── RESIZE & CONVERT TAB ─────────────────────────────────────────────────────

function ResizeTab() {
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const { addActivity } = useActivityStore();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";
  const [srcFile, setSrcFile] = useState<File | null>(null);
  const [srcUrl, setSrcUrl] = useState("");
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [lockRatio, setLockRatio] = useState(true);
  const [format, setFormat] = useState<OutputFormat>("image/png");
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [outputLabel, setOutputLabel] = useState("");
  const prevBlobUrl = useRef("");

  const loadFile = (file: File) => {
    if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
    setSrcFile(file);
    setResult(null); setError("");
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    const img = new window.Image();
    img.onload = () => {
      setOrigW(img.naturalWidth); setOrigH(img.naturalHeight);
      setWidth(String(img.naturalWidth)); setHeight(String(img.naturalHeight));
    };
    img.src = url;
  };

  const handleWidthChange = (val: string) => {
    setWidth(val);
    if (lockRatio && origW && origH) {
      const n = parseInt(val);
      if (!isNaN(n)) setHeight(String(Math.round((n / origW) * origH)));
    }
  };

  const handleHeightChange = (val: string) => {
    setHeight(val);
    if (lockRatio && origW && origH) {
      const n = parseInt(val);
      if (!isNaN(n)) setWidth(String(Math.round((n / origH) * origW)));
    }
  };

  const handleProcess = async () => {
    if (!srcFile) return;
    const tw = parseInt(width), th = parseInt(height);
    if (!tw || !th || tw < 1 || th < 1) return;
    const allowed = await checkUsage("image-tools");
    if (!allowed) return;
    setProcessing(true); setError("");
    try {
      const r = await processImage(srcFile, {
        targetW: tw, targetH: th, format,
        quality: format === "image/png" ? 1 : 0.92,
      });
      if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
      prevBlobUrl.current = r.url;
      setOutputLabel(`${tw} × ${th} px`);
      setResult(r);
      const label = `Resized: ${srcFile.name.slice(0, 30)} → ${tw}×${th}`;
      fetch("/api/image-tools", { method: "POST", headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId }, body: JSON.stringify({ label }) }).catch(() => {});
      addActivity({ type: "image-tools", label, tag: "Resize" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    if (srcUrl) URL.revokeObjectURL(srcUrl);
    if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
    setSrcFile(null); setSrcUrl(""); setResult(null); setError(""); setWidth(""); setHeight("");
  };

  return (
    <div className="space-y-5">
      {error && <ErrorMsg message={error} onDismiss={() => setError("")} />}
      {!srcFile && <UploadArea onFile={loadFile} label="Drop image to resize or convert" />}

      {srcFile && !result && !processing && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          <div className="glass-panel rounded-2xl overflow-hidden border border-white/[0.06]">
            <div className="bg-surface-container-low/40">
              <img src={srcUrl} alt="Source" className="w-full max-h-56 object-contain" />
            </div>
            <div className="p-4 flex items-center justify-between text-sm">
              <span className="text-on-surface-variant">
                Original: <span className="text-on-surface font-semibold">{origW} × {origH} px</span>
              </span>
              <button onClick={reset} className="text-xs text-on-surface-variant hover:text-on-surface transition-colors">
                Change image
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 border border-white/[0.06] space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11px] font-bold text-on-surface-variant/50 uppercase tracking-widest">Dimensions</p>
                <button onClick={() => setLockRatio(!lockRatio)}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                    lockRatio ? "border-secondary/40 bg-secondary/10 text-secondary" : "border-white/10 text-on-surface-variant hover:border-white/20"
                  }`}>
                  <span className="material-symbols-outlined text-[14px]">{lockRatio ? "lock" : "lock_open"}</span>
                  {lockRatio ? "Locked" : "Free"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-on-surface-variant/50 uppercase tracking-widest block mb-1.5">Width (px)</label>
                  <input type="number" value={width} onChange={(e) => handleWidthChange(e.target.value)} min={1}
                    className="w-full bg-surface-container border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-secondary/50 focus:ring-1 focus:ring-secondary/30 transition-all" />
                </div>
                <div>
                  <label className="text-[10px] text-on-surface-variant/50 uppercase tracking-widest block mb-1.5">Height (px)</label>
                  <input type="number" value={height} onChange={(e) => handleHeightChange(e.target.value)} min={1}
                    className="w-full bg-surface-container border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-secondary/50 focus:ring-1 focus:ring-secondary/30 transition-all" />
                </div>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold text-on-surface-variant/50 uppercase tracking-widest mb-2">Quick Presets</p>
              <div className="flex flex-wrap gap-2">
                {[{ label: "800×600", w: 800, h: 600 }, { label: "1280×720", w: 1280, h: 720 },
                  { label: "1920×1080", w: 1920, h: 1080 }, { label: "2560×1440", w: 2560, h: 1440 }].map((p) => (
                  <button key={p.label} onClick={() => { setWidth(String(p.w)); setHeight(String(p.h)); setLockRatio(false); }}
                    className="text-xs px-3 py-1.5 rounded-lg border border-white/[0.08] bg-surface-container text-on-surface-variant hover:border-primary/30 hover:text-primary transition-colors">
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <FormatSelector value={format} onChange={setFormat} />

            <button onClick={handleProcess} disabled={!width || !height}
              className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[18px]">photo_size_select_large</span>
              Resize & Convert
            </button>
          </div>
        </motion.div>
      )}

      {processing && <ProcessingSpinner label="Resizing image…" />}

      {result && (
        <ResultCard url={result.url} outputSize={result.size}
          originalSize={srcFile?.size ?? 0} format={format} label={outputLabel} onReset={reset} />
      )}
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
}

// ─── CROP FOR SOCIAL TAB ──────────────────────────────────────────────────────

interface SocialPreset { label: string; w: number; h: number; }
interface SocialPlatform { id: string; label: string; icon: string; presets: SocialPreset[]; }

const SOCIAL_PLATFORMS: SocialPlatform[] = [
  { id: "instagram", label: "Instagram", icon: "photo_camera", presets: [
    { label: "Square Post", w: 1080, h: 1080 }, { label: "Portrait Post", w: 1080, h: 1350 },
    { label: "Story / Reel", w: 1080, h: 1920 }, { label: "Profile Photo", w: 320, h: 320 },
  ]},
  { id: "facebook", label: "Facebook", icon: "thumb_up", presets: [
    { label: "Cover Photo", w: 851, h: 315 }, { label: "Post Image", w: 1200, h: 630 },
    { label: "Profile Photo", w: 170, h: 170 }, { label: "Event Cover", w: 1920, h: 1005 },
  ]},
  { id: "tiktok", label: "TikTok", icon: "music_video", presets: [
    { label: "Video Cover", w: 1080, h: 1920 }, { label: "Profile Photo", w: 200, h: 200 },
  ]},
  { id: "twitter", label: "Twitter / X", icon: "alternate_email", presets: [
    { label: "Post Image", w: 1200, h: 675 }, { label: "Header Banner", w: 1500, h: 500 },
    { label: "Profile Photo", w: 400, h: 400 },
  ]},
  { id: "youtube", label: "YouTube", icon: "play_circle", presets: [
    { label: "Thumbnail", w: 1280, h: 720 }, { label: "Channel Art", w: 2560, h: 1440 },
    { label: "Profile Photo", w: 800, h: 800 },
  ]},
  { id: "linkedin", label: "LinkedIn", icon: "work", presets: [
    { label: "Profile Photo", w: 400, h: 400 }, { label: "Banner", w: 1584, h: 396 },
    { label: "Post Image", w: 1200, h: 627 },
  ]},
];

function CropTab() {
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const { addActivity } = useActivityStore();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";
  const [srcFile, setSrcFile] = useState<File | null>(null);
  const [srcUrl, setSrcUrl] = useState("");
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [platform, setPlatform] = useState("instagram");
  const [preset, setPreset] = useState<SocialPreset | null>(null);
  const [format, setFormat] = useState<OutputFormat>("image/jpeg");
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [outputLabel, setOutputLabel] = useState("");
  const prevBlobUrl = useRef("");

  const loadFile = (file: File) => {
    if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
    setSrcFile(file); setResult(null); setPreset(null); setError("");
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    const img = new window.Image();
    img.onload = () => { setOrigW(img.naturalWidth); setOrigH(img.naturalHeight); };
    img.src = url;
  };

  const currentPlatform = SOCIAL_PLATFORMS.find((p) => p.id === platform)!;

  const handleCrop = async () => {
    if (!srcFile || !preset) return;
    const allowed = await checkUsage("image-tools");
    if (!allowed) return;
    setProcessing(true); setError("");
    try {
      const crop = centerCropParams(origW, origH, preset.w, preset.h);
      const r = await processImage(srcFile, {
        targetW: preset.w, targetH: preset.h, format,
        quality: format === "image/png" ? 1 : 0.92, crop,
      });
      if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
      prevBlobUrl.current = r.url;
      setOutputLabel(`${currentPlatform.label} — ${preset.label} (${preset.w}×${preset.h})`);
      setResult(r);
      const label = `Cropped for ${currentPlatform.label}: ${preset.label}`;
      fetch("/api/image-tools", { method: "POST", headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId }, body: JSON.stringify({ label }) }).catch(() => {});
      addActivity({ type: "image-tools", label, tag: "Crop" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    if (srcUrl) URL.revokeObjectURL(srcUrl);
    if (prevBlobUrl.current) URL.revokeObjectURL(prevBlobUrl.current);
    setSrcFile(null); setSrcUrl(""); setResult(null); setPreset(null); setError("");
  };

  return (
    <div className="space-y-5">
      {error && <ErrorMsg message={error} onDismiss={() => setError("")} />}
      {!srcFile && <UploadArea onFile={loadFile} label="Drop image to crop for social media" />}

      {srcFile && !result && !processing && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          <div className="glass-panel rounded-2xl overflow-hidden border border-white/[0.06]">
            <div className="bg-surface-container-low/40">
              <img src={srcUrl} alt="Source" className="w-full max-h-56 object-contain" />
            </div>
            <div className="p-4 flex items-center justify-between text-sm">
              <span className="text-on-surface-variant">
                {origW} × {origH} px · <span className="font-semibold text-on-surface">{formatBytes(srcFile.size)}</span>
              </span>
              <button onClick={reset} className="text-xs text-on-surface-variant hover:text-on-surface transition-colors">
                Change image
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 border border-white/[0.06] space-y-5">
            <div>
              <p className="text-[11px] font-bold text-on-surface-variant/50 uppercase tracking-widest mb-3">Platform</p>
              <div className="grid grid-cols-3 gap-2">
                {SOCIAL_PLATFORMS.map((p) => (
                  <button key={p.id} onClick={() => { setPlatform(p.id); setPreset(null); }}
                    className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-semibold transition-all ${
                      platform === p.id
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-white/[0.06] bg-surface-container text-on-surface-variant hover:border-white/20"
                    }`}>
                    <span className="material-symbols-outlined text-[20px]">{p.icon}</span>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold text-on-surface-variant/50 uppercase tracking-widest mb-3">
                {currentPlatform.label} Presets
              </p>
              <div className="space-y-2">
                {currentPlatform.presets.map((p) => (
                  <button key={p.label} onClick={() => setPreset(p)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm transition-all ${
                      preset?.label === p.label
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-white/[0.06] bg-surface-container text-on-surface-variant hover:border-white/20 hover:text-on-surface"
                    }`}>
                    <span className="font-medium">{p.label}</span>
                    <span className="text-xs opacity-60">{p.w} × {p.h}</span>
                  </button>
                ))}
              </div>
            </div>

            <FormatSelector value={format} onChange={setFormat} />

            <button onClick={handleCrop} disabled={!preset}
              className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[18px]">crop</span>
              {preset ? `Crop for ${currentPlatform.label}` : "Select a preset above"}
            </button>
          </div>
        </motion.div>
      )}

      {processing && <ProcessingSpinner label="Cropping image…" />}

      {result && (
        <ResultCard url={result.url} outputSize={result.size}
          originalSize={srcFile?.size ?? 0} format={format} label={outputLabel} onReset={reset} />
      )}
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

const TABS = [
  { id: "compress" as Tab, label: "Compress", icon: "compress" },
  { id: "resize" as Tab, label: "Resize & Convert", icon: "photo_size_select_large" },
  { id: "crop" as Tab, label: "Crop for Social", icon: "crop" },
];

export default function ImageToolsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("compress");
  useGuestSession();

  return (
    <Layout title="Image Tools">
      <main className="flex-1 overflow-auto p-4 md:p-6 relative">
        <div className="max-w-4xl mx-auto relative z-10">

          <motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-emerald-400 text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                photo_size_select_large
              </span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Image Tools
            </h1>
            <p className="text-on-surface-variant max-w-lg mx-auto text-sm">
              Compress, resize, convert and crop for social media. Processed in a background worker — no freezing, no uploads.
            </p>
          </motion.header>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex justify-center mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 text-xs text-emerald-400">
              <span className="material-symbols-outlined text-[14px]">lock</span>
              Processed locally — images never leave your device
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
            className="glass-panel rounded-2xl p-1.5 mb-6 flex gap-1">
            {TABS.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex flex-col sm:flex-row items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? "bg-primary/15 border border-primary/30 text-primary"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-white/[0.03]"
                }`}>
                <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden text-[10px]">{tab.label.split(" ")[0]}</span>
              </button>
            ))}
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div key={activeTab}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
              {activeTab === "compress" && <CompressTab />}
              {activeTab === "resize" && <ResizeTab />}
              {activeTab === "crop" && <CropTab />}
            </motion.div>
          </AnimatePresence>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            className="mt-8 glass-panel rounded-2xl p-5 border border-white/[0.06]">
            <p className="text-[11px] font-bold text-on-surface-variant/50 uppercase tracking-widest mb-3">Format Guide</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { fmt: "JPEG", icon: "photo", desc: "Best for photos. Smaller files, lossy compression." },
                { fmt: "PNG", icon: "layers", desc: "Best for graphics & transparency. Lossless, larger files." },
                { fmt: "WebP", icon: "rocket_launch", desc: "Best overall. Smaller than JPEG, supports transparency." },
              ].map((f) => (
                <div key={f.fmt} className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary text-[18px] mt-0.5">{f.icon}</span>
                  <div>
                    <p className="font-semibold text-on-surface text-xs">{f.fmt}</p>
                    <p className="text-on-surface-variant text-xs mt-0.5">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

        </div>
      </main>
    </Layout>
  );
}
