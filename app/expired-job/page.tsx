"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

const TYPE_META: Record<string, { label: string; href: string; icon: string; color: string }> = {
  "video-converter":    { label: "Video Converter",    href: "/video-converter",    icon: "video_settings", color: "text-orange-400" },
  "document-converter": { label: "Document Converter", href: "/document-converter", icon: "description",    color: "text-emerald-400" },
  "vocal-remover":      { label: "Vocal Remover",      href: "/vocal-remover",      icon: "music_off",      color: "text-emerald-400" },
  "transcript":         { label: "Transcription",      href: "/transcript",         icon: "graphic_eq",     color: "text-amber-400" },
  "subtitle":           { label: "Subtitle Generator", href: "/subtitle",           icon: "subtitles",      color: "text-amber-400" },
};

function ExpiredContent() {
  const params = useSearchParams();
  const type = params.get("type") ?? "";
  const meta = TYPE_META[type];

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-6">
      {/* Background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-md w-full text-center">
        {/* Animated icon */}
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 18 }}
          className="w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-500/20 to-orange-600/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-6 relative"
        >
          <div className="absolute inset-0 bg-amber-500/10 rounded-3xl blur-xl" />
          <span className="material-symbols-outlined text-5xl text-amber-400 relative" style={{ fontVariationSettings: "'FILL' 1" }}>
            timer_off
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-on-surface mb-3">
            Download Expired
          </h1>
          <p className="text-on-surface-variant leading-relaxed mb-2">
            This file is no longer available. Converted files are kept for{" "}
            <span className="text-amber-400 font-semibold">30 minutes</span> after processing completes.
          </p>
          <p className="text-on-surface-variant/60 text-sm mb-8">
            To get the file again, simply run the conversion one more time.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="flex flex-col sm:flex-row gap-3 justify-center"
        >
          {meta && (
            <Link href={meta.href}>
              <button className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-400 font-semibold hover:from-amber-500/30 hover:to-orange-500/30 transition-all w-full sm:w-auto">
                <span className={`material-symbols-outlined text-[18px] ${meta.color}`}>{meta.icon}</span>
                Convert Again
              </button>
            </Link>
          )}
          <Link href="/tools">
            <button className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/10 text-on-surface-variant hover:bg-white/5 hover:border-white/20 transition-all w-full sm:w-auto">
              <span className="material-symbols-outlined text-[18px]">apps</span>
              All Tools
            </button>
          </Link>
        </motion.div>

        {/* Expiry info strip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-10 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-left"
        >
          <p className="text-xs font-semibold text-on-surface-variant/50 uppercase tracking-wider mb-2">How it works</p>
          <div className="space-y-1.5">
            {[
              { icon: "upload_file", text: "You upload or link a file" },
              { icon: "settings", text: "Server processes it in the background" },
              { icon: "download", text: "File available for download for 30 minutes" },
              { icon: "delete", text: "Automatically deleted after expiry" },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px] text-on-surface-variant/40">{icon}</span>
                <span className="text-xs text-on-surface-variant/60">{text}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function ExpiredJobPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <span className="material-symbols-outlined animate-spin text-3xl text-on-surface-variant/40">progress_activity</span>
      </div>
    }>
      <ExpiredContent />
    </Suspense>
  );
}
