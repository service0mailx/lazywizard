"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Layout } from "../components/Layout";
import { useActivityStore, formatTimeAgo, activityIconMap } from "../hooks/useActivityStore";
import { useActivitySync } from "../hooks/useActivitySync";

interface UsageData {
  total: number;
  byTool: Record<string, number>;
  limit: number | null;
  remaining: number | null;
  tier: string;
}

interface ConversionJobEntry {
  id: string;
  type: string;
  status: string;
  originalName: string;
  outputFiles: { name: string; mime: string; label: string; key: string }[];
  expiresIn: number;
  createdAt: string;
}

const quickActions = [
  { label: "AI Chat", icon: "forum", href: "/chat", color: "primary" },
  { label: "Generate Image", icon: "image", href: "/image", color: "primary" },
  { label: "Transcribe", icon: "graphic_eq", href: "/transcript", color: "secondary" },
  { label: "Download", icon: "download", href: "/downloader", color: "secondary" },
  { label: "Spotify", icon: "music_note", href: "/spotify", color: "secondary" },
];

const activityHref = (type: string) => {
  if (type === "image") return "/image";
  if (type === "transcript") return "/transcript";
  if (type === "download") return "/downloader";
  if (type === "spotify") return "/spotify";
  return "/chat";
};

const activityColor = (type: string) => {
  if (type === "image") return "text-primary group-hover:border-primary/30";
  if (type === "transcript") return "text-secondary group-hover:border-secondary/30";
  if (type === "download") return "text-primary group-hover:border-primary/30";
  if (type === "spotify") return "text-[#1DB954] group-hover:border-[#1DB954]/30";
  return "text-secondary group-hover:border-secondary/30";
};

function convTypeLabel(type: string) {
  if (type === "video-converter") return "Video";
  if (type === "document-converter") return "Document";
  if (type === "vocal-remover") return "Vocal Stems";
  if (type === "transcript") return "Transcript";
  if (type === "subtitle") return "Subtitles";
  return type;
}

function convTypeIcon(type: string) {
  if (type === "video-converter") return "video_settings";
  if (type === "document-converter") return "description";
  if (type === "vocal-remover") return "music_off";
  if (type === "transcript") return "graphic_eq";
  if (type === "subtitle") return "subtitles";
  return "sync";
}

function convTypeColor(type: string) {
  if (type === "video-converter") return "text-orange-400";
  if (type === "document-converter") return "text-emerald-400";
  if (type === "vocal-remover") return "text-emerald-400";
  if (type === "transcript") return "text-amber-400";
  if (type === "subtitle") return "text-amber-400";
  return "text-on-surface-variant";
}

function formatExpiry(secs: number) {
  if (secs <= 0) return "Expired";
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [convJobs, setConvJobs] = useState<ConversionJobEntry[]>([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const { activities, loading: activityLoading } = useActivityStore();
  useActivitySync();
  const recent = activities.slice(0, 6);

  const fetchJobs = () => {
    fetch("/api/my-jobs")
      .then((r) => r.json())
      .then((d) => { if (d.jobs) setConvJobs(d.jobs); })
      .catch(() => {});
  };

  // Auto-refresh every 8s while any job is processing
  useEffect(() => {
    if (!convJobs.some((j) => j.status === "processing")) return;
    const t = setInterval(fetchJobs, 8000);
    return () => clearInterval(t);
  }, [convJobs]);

  const handleCancel = async (jobId: string) => {
    setCancellingId(jobId);
    try {
      await fetch(`/api/my-jobs?jobId=${jobId}`, { method: "DELETE" });
      setConvJobs((prev) => prev.filter((j) => j.id !== jobId));
    } finally {
      setCancellingId(null);
    }
  };

  useEffect(() => {
    fetch("/api/usage/today")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setUsage(data);
      })
      .catch(() => {});
    fetchJobs();
  }, []);

  const isUnlimited = usage
    ? usage.tier === "admin" || usage.tier === "lifetime" || usage.limit === null || usage.limit === Infinity
    : false;
  const progress = usage
    ? isUnlimited
      ? 100
      : Math.min(100, (usage.total / (usage.limit || 1)) * 100)
    : 0;
  const isLow = usage && !isUnlimited ? (usage.remaining || 0) <= 2 : false;
  const planLabel = session?.user?.plan
    ? (session.user.plan as string).charAt(0).toUpperCase() + (session.user.plan as string).slice(1)
    : "Free";

  return (
    <Layout title="Dashboard">
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-[1280px] mx-auto">
          {/* Welcome */}
          <motion.header
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 md:mb-8"
          >
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Welcome back{session?.user?.name ? ", " + session.user.name.split(" ")[0] : ""}
            </h1>
            <p className="text-base text-on-surface-variant">
              Here is a quick overview of your AI toolkit usage.
            </p>
          </motion.header>

          {/* Stat mini-cards */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="grid grid-cols-3 gap-3 md:gap-4 mb-4 md:mb-6"
          >
            {[
              {
                label: "Today",
                value: usage ? `${usage.total}` : "—",
                sub: "requests",
                icon: "today",
                color: "text-secondary",
                glow: "rgba(86,220,245,0.15)",
              },
              {
                label: "Remaining",
                value: usage ? (isUnlimited ? "∞" : `${usage.remaining ?? 0}`) : "—",
                sub: isUnlimited ? "unlimited" : "today",
                icon: "data_usage",
                color: isLow ? "text-error" : "text-primary",
                glow: isLow ? "rgba(255,138,128,0.15)" : "rgba(220,200,255,0.15)",
              },
              {
                label: "Plan",
                value: planLabel,
                sub: "current tier",
                icon: "workspace_premium",
                color: "text-primary",
                glow: "rgba(220,200,255,0.15)",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="glass-panel rounded-xl p-3 md:p-4 border border-white/[0.06] relative overflow-hidden"
                style={{ boxShadow: `0 0 24px ${stat.glow}` }}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`material-symbols-outlined text-[16px] ${stat.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>{stat.icon}</span>
                  <span className="text-[10px] font-bold text-on-surface-variant/50 uppercase tracking-widest">{stat.label}</span>
                </div>
                <p className={`text-xl md:text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-[11px] text-on-surface-variant/50">{stat.sub}</p>
              </div>
            ))}
          </motion.div>

          {/* Recent Conversions — above fold, only when there are jobs */}
          {convJobs.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="glass-panel rounded-2xl p-5 md:p-6 mb-4 md:mb-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-secondary text-xl">sync_alt</span>
                <h2 className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface text-base">
                  Recent Conversions
                </h2>
                {convJobs.some((j) => j.status === "processing") && (
                  <span className="ml-auto text-[11px] text-amber-400 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px] animate-spin">progress_activity</span>
                    Updating...
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {convJobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-surface-container/50 border border-white/[0.04]"
                  >
                    <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/[0.06] flex items-center justify-center shrink-0">
                      <span className={`material-symbols-outlined text-base ${convTypeColor(job.type)}`}>
                        {convTypeIcon(job.type)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-on-surface truncate">{job.originalName}</p>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {convTypeLabel(job.type)}
                        {job.status === "done" && job.expiresIn > 0 && (
                          <span className={`ml-2 ${job.expiresIn < 120 ? "text-amber-400" : ""}`}>
                            · expires {formatExpiry(job.expiresIn)}
                          </span>
                        )}
                        {job.status === "processing" && <span className="ml-2 text-amber-400">· in progress</span>}
                        {job.status === "error" && <span className="ml-2 text-destructive">· failed</span>}
                      </p>
                    </div>
                    {job.status === "done" && job.outputFiles.length > 0 && job.expiresIn > 0 && (
                      <div className="flex gap-1.5 shrink-0">
                        {job.outputFiles.map((f) => (
                          <a
                            key={f.key}
                            href={
                              job.type === "vocal-remover"
                                ? `/api/vocal-remover?jobId=${job.id}&download=${f.key}`
                                : job.type === "video-converter"
                                ? `/api/video-converter?jobId=${job.id}&action=download`
                                : job.type === "document-converter"
                                ? `/api/document-converter?jobId=${job.id}&action=download`
                                : job.type === "transcript"
                                ? `/api/transcript?jobId=${job.id}&download=1`
                                : `/api/subtitle?jobId=${job.id}&download=1`
                            }
                            download={f.name}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-secondary/10 border border-secondary/20 text-secondary hover:bg-secondary/20 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[12px]">download</span>
                            {f.label}
                          </a>
                        ))}
                      </div>
                    )}
                    {job.status === "processing" && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="material-symbols-outlined text-[14px] text-amber-400 animate-spin">progress_activity</span>
                        <Link
                          href={
                            job.type === "transcript"
                              ? `/transcript?resume=${job.id}`
                              : job.type === "subtitle"
                              ? `/subtitle?resume=${job.id}`
                              : `/${job.type}`
                          }
                          className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold bg-white/5 border border-white/10 text-on-surface-variant hover:bg-white/10 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[12px]">open_in_new</span>
                          View
                        </Link>
                        <button
                          onClick={() => handleCancel(job.id)}
                          disabled={cancellingId === job.id}
                          className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold bg-destructive/10 border border-destructive/20 text-destructive hover:bg-destructive/20 transition-colors disabled:opacity-50"
                          title="Cancel job"
                        >
                          {cancellingId === job.id
                            ? <span className="material-symbols-outlined text-[12px] animate-spin">progress_activity</span>
                            : <span className="material-symbols-outlined text-[12px]">close</span>
                          }
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {/* Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6">

            {/* Usage Card — col 8 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="md:col-span-8 glass-panel rounded-2xl p-6 md:p-8 relative overflow-hidden group"
            >
              {/* Glow orb */}
              <div className="absolute right-0 top-0 w-64 h-64 bg-secondary/10 rounded-full blur-[80px] group-hover:bg-secondary/20 transition-all duration-500 pointer-events-none" />

              <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="flex-1 min-w-0">
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface mb-2">
                    Usage today
                  </h3>

                  {usage ? (
                    <>
                      <div className="flex items-center gap-3 mb-4 flex-wrap">
                        <span className="px-3 py-1 bg-surface-container rounded-full text-xs font-semibold text-on-surface-variant uppercase tracking-wide border border-white/[0.08]">
                          {planLabel} plan
                        </span>
                        <span className={`font-bold text-sm ${isLow ? "text-error" : "text-primary"}`}>
                          {isUnlimited ? "∞ unlimited" : `${usage.total}/${usage.limit} used`}
                        </span>
                      </div>

                      {/* Gradient progress bar */}
                      <div className="w-full max-w-md h-2 bg-surface-container-highest rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.9, ease: "easeOut" }}
                          className={`h-full rounded-full relative ${
                            isLow
                              ? "bg-error"
                              : isUnlimited
                                ? "bg-gradient-to-r from-primary to-secondary"
                                : progress > 80
                                  ? "bg-error"
                                  : "bg-gradient-to-r from-primary to-secondary"
                          }`}
                        >
                          <div className="absolute inset-0 bg-white/20 blur-[2px] rounded-full" />
                        </motion.div>
                      </div>

                      {Object.keys(usage.byTool).length > 0 && (
                        <div className="flex gap-3 mt-4 flex-wrap">
                          {Object.entries(usage.byTool).map(([tool, count]) => (
                            <div key={tool} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container/60 border border-white/[0.06]">
                              <span className="text-xs text-on-surface-variant capitalize">{tool}</span>
                              <span className="text-xs font-bold text-on-surface">{count}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center gap-2 py-2">
                      <span className="material-symbols-outlined animate-spin text-primary text-xl">progress_activity</span>
                      <span className="text-sm text-on-surface-variant">Loading usage…</span>
                    </div>
                  )}
                </div>

                {/* Upgrade CTA */}
                {!isUnlimited && (
                  <Link
                    href="/billing"
                    className="shrink-0 px-5 py-3 rounded-full bg-primary text-on-primary text-sm font-bold whitespace-nowrap shadow-[0_0_15px_rgba(208,188,255,0.3)] hover:opacity-90 transition-opacity"
                  >
                    Upgrade for unlimited
                  </Link>
                )}
                {isUnlimited && (
                  <Link
                    href="/billing"
                    className="shrink-0 px-5 py-3 rounded-full bg-surface-container border border-white/[0.08] text-on-surface text-sm font-semibold whitespace-nowrap hover:border-white/20 transition-colors"
                  >
                    Manage Plan
                  </Link>
                )}
              </div>

              {/* Low usage warning */}
              {isLow && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative z-10 mt-4 flex items-center gap-3 p-3 rounded-xl bg-error/10 border border-error/20"
                >
                  <span className="material-symbols-outlined text-error text-[20px]">warning</span>
                  <p className="text-sm text-error flex-1">Running low — {usage?.remaining} use{usage?.remaining !== 1 ? "s" : ""} remaining today.</p>
                  <Link href="/billing" className="text-xs font-bold text-error hover:underline shrink-0">Upgrade</Link>
                </motion.div>
              )}
            </motion.div>

            {/* Top Tools — col 4 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="md:col-span-4 glass-panel rounded-2xl p-5 flex flex-col border border-white/[0.06]"
            >
              <h4 className="font-[family-name:var(--font-space-grotesk)] font-semibold text-on-surface mb-4 flex items-center gap-2 text-base">
                <span className="material-symbols-outlined text-[18px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>bolt</span>
                Your Top Tools
              </h4>
              <div className="flex flex-col gap-2 flex-1">
                {[
                  { label: "AI Chat", icon: "forum", href: "/chat", color: "text-violet-400", bg: "bg-violet-500/10" },
                  { label: "Image Gen", icon: "image", href: "/image", color: "text-pink-400", bg: "bg-pink-500/10" },
                  { label: "Prompt Builder", icon: "auto_fix_high", href: "/prompt-builder", color: "text-primary", bg: "bg-primary/10" },
                  { label: "Downloader", icon: "download", href: "/downloader", color: "text-secondary", bg: "bg-secondary/10" },
                ].map((tool) => (
                  <Link key={tool.href} href={tool.href}>
                    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-white/[0.05] hover:bg-white/[0.04] hover:border-white/[0.12] transition-all group">
                      <div className={`w-8 h-8 rounded-lg ${tool.bg} flex items-center justify-center shrink-0`}>
                        <span className={`material-symbols-outlined text-[18px] ${tool.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>{tool.icon}</span>
                      </div>
                      <span className="text-sm font-medium text-on-surface-variant group-hover:text-on-surface transition-colors">{tool.label}</span>
                      <span className="material-symbols-outlined text-[16px] text-on-surface-variant/30 group-hover:text-on-surface-variant/70 group-hover:translate-x-0.5 transition-all ml-auto">arrow_forward</span>
                    </div>
                  </Link>
                ))}
              </div>
            </motion.div>

            {/* Quick Actions — full width */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 }}
              className="md:col-span-12 glass-panel rounded-2xl p-5 md:p-6"
            >
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                <span className="material-symbols-outlined text-secondary">rocket_launch</span>
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                  Quick Actions
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {quickActions.map((action, index) => (
                  <motion.div
                    key={action.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18 + index * 0.05 }}
                  >
                    <Link href={action.href}>
                      <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-surface-container/40 border border-white/[0.04] hover:bg-white/[0.05] hover:border-primary/20 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(208,188,255,0.08)] transition-all cursor-pointer group">
                        <div
                          className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-all group-hover:scale-110 ${
                            action.color === "primary"
                              ? "bg-primary/10 border-primary/20 group-hover:shadow-[0_0_12px_rgba(208,188,255,0.25)]"
                              : "bg-secondary/10 border-secondary/20 group-hover:shadow-[0_0_12px_rgba(86,220,245,0.25)]"
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[20px] ${
                              action.color === "primary" ? "text-primary" : "text-secondary"
                            }`}
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            {action.icon}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-on-surface-variant group-hover:text-on-surface transition-colors">
                          {action.label}
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Recent Activity — full width */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="md:col-span-12"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-bold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary">history</span>
                  Recent Activity
                </h3>
                <Link href="/history" className="text-sm text-secondary font-semibold hover:underline">
                  View All
                </Link>
              </div>

              {activityLoading ? (
                <div className="glass-panel rounded-2xl flex items-center justify-center py-14 border border-white/[0.06]">
                  <span className="material-symbols-outlined animate-spin text-2xl text-on-surface-variant/40">progress_activity</span>
                </div>
              ) : recent.length === 0 ? (
                <div className="glass-panel rounded-2xl flex flex-col items-center justify-center py-14 text-center border border-white/[0.06]">
                  <div className="w-14 h-14 rounded-full bg-surface-container border border-white/[0.08] flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-3xl text-outline-variant/50">history</span>
                  </div>
                  <p className="text-sm font-medium text-on-surface mb-1">No activity yet</p>
                  <p className="text-xs text-on-surface-variant/60 mb-5">Start using a tool to see your history here.</p>
                  <Link href="/chat" className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold hover:bg-primary/20 transition-colors">
                    <span className="material-symbols-outlined text-[16px]">forum</span>
                    Start with AI Chat
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {recent.map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.22 + index * 0.04 }}
                    >
                      <Link href={activityHref(item.type)}>
                        <div className="glass-panel rounded-xl p-4 flex items-center justify-between hover:bg-surface-container-high/40 transition-colors cursor-pointer group border border-white/[0.06]">
                          <div className="flex items-center gap-4 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-lg bg-surface-container border border-white/[0.08] flex items-center justify-center shrink-0 transition-colors ${activityColor(item.type)}`}
                            >
                              <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                                {activityIconMap[item.type] || "history"}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-on-surface truncate">{item.label}</p>
                              <p className="text-[12px] text-on-surface-variant/70">{formatTimeAgo(item.timestamp)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="px-2 py-0.5 bg-surface-container-high rounded-lg text-[11px] font-semibold text-on-surface-variant/80 border border-white/[0.04]">
                              {item.tag}
                            </span>
                            <span className="material-symbols-outlined text-[18px] text-on-surface-variant/30 group-hover:text-on-surface-variant/70 group-hover:translate-x-0.5 transition-all">
                              chevron_right
                            </span>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>


          </div>
        </div>
      </main>
    </Layout>
  );
}
