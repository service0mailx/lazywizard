"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "../components/Logo";

const sections = [
  {
    id: "data-collection",
    icon: "database",
    color: "primary" as const,
    heading: "Data Collection",
    body: "We collect only the data essential to deliver requested outputs: prompt inputs, tool configuration, and standard request headers (IP address, user-agent, timestamps for security). We do not sell, share, or repurpose your prompts for model training. Uploaded files are processed in-memory and discarded immediately after your result is returned — never retained on disk.",
  },
  {
    id: "usage-tracking",
    icon: "monitoring",
    color: "secondary" as const,
    heading: "Usage Tracking",
    body: "We log which tools you use and how many requests you make per day. This data is used exclusively to enforce daily limits and display your usage history inside the app. Usage data is tied to your account or guest session ID — never to a third-party advertising profile.",
    bullets: [
      "Tool usage and daily request counts — used only for limit enforcement.",
      "Activity history displayed within your personal dashboard.",
      "Aggregate anonymised stats to improve reliability — never tied to your identity.",
    ],
  },
  {
    id: "cookies",
    icon: "cookie",
    color: "primary" as const,
    heading: "Cookies & Local State",
    body: "We use a signed HttpOnly session cookie for authentication (expires after 30 days of inactivity or on logout), localStorage for guest session IDs and UI preferences, and nothing else. We do not use third-party tracking cookies, advertising cookies, or tracking pixels of any kind.",
  },
  {
    id: "third-parties",
    icon: "cloud",
    color: "secondary" as const,
    heading: "Third-Party Services",
    body: "LazyWizard integrates with OpenAI (AI chat and image generation), Stripe (payment processing — we never store full card numbers), and yt-dlp for accessing public media on your behalf. Each provider has their own privacy policy that governs how they handle data transmitted to them. We recommend reviewing OpenAI's and Stripe's policies for full details.",
  },
  {
    id: "your-rights",
    icon: "admin_panel_settings",
    color: "primary" as const,
    heading: "Your Rights",
    body: "You may access, correct, export, or delete your personal data at any time from the Settings page. Deletion removes all stored activity, usage history, and account metadata within 30 days. To exercise any right or ask a question, email support@lazywizard.app — we respond within 5 business days.",
  },
  {
    id: "security",
    icon: "shield_lock",
    color: "secondary" as const,
    heading: "Security",
    body: "All data in transit is encrypted via HTTPS/TLS. Passwords are hashed with bcrypt (work factor 12). Sessions use signed server-side tokens. Despite these measures, no system is completely secure — we recommend using a unique, strong password for your LazyWizard account.",
    bullets: [
      "All data in transit encrypted via HTTPS/TLS.",
      "Passwords hashed with bcrypt (work factor 12) — never stored in plain text.",
      "Signed server-side session tokens with 30-day inactivity expiry.",
    ],
  },
];

export default function PrivacyPage() {
  const [active, setActive] = useState(sections[0].id);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">

      {/* Atmospheric glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[5%] w-[700px] h-[700px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(80,215,240,0.05) 0%, transparent 70%)" }} />
        <div className="absolute bottom-[10%] left-[-5%] w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(220,200,255,0.04) 0%, transparent 70%)" }} />
      </div>

      {/* Header */}
      <header className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? "bg-background/90 backdrop-blur-2xl border-b border-outline-variant/20 shadow-[0_1px_0_rgba(255,255,255,0.04)]"
          : "bg-transparent border-b border-transparent"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-on-surface-variant hover:text-primary transition-colors group">
            <div className="w-8 h-8 rounded-lg border border-outline-variant/30 bg-surface-container/60 flex items-center justify-center group-hover:border-primary/40 group-hover:bg-primary/8 transition-all">
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-0.5 transition-transform">arrow_back</span>
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest hidden sm:block">Back</span>
          </Link>

          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <Logo className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-base tracking-tight text-on-surface">LazyWizard</span>
          </Link>

          <div className="flex items-center gap-2 text-on-surface-variant/40">
            <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>shield_lock</span>
            <span className="text-[11px] font-mono uppercase tracking-widest hidden sm:block">Privacy</span>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 border-b border-outline-variant/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 py-14 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              {/* Badge row */}
              <div className="flex items-center gap-3 mb-5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary/10 border border-secondary/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary" style={{ boxShadow: "0 0 6px rgba(80,215,240,0.6)" }} />
                  <span className="text-[10px] font-mono text-secondary uppercase tracking-widest">Legal / Privacy</span>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container border border-outline-variant/20">
                  <span className="text-[10px] font-mono text-on-surface-variant/50 uppercase tracking-widest">Updated May 2026</span>
                </div>
              </div>

              {/* Title */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tight leading-none mb-4">
                <span className="text-on-surface">Privacy</span>{" "}
                <span style={{ background: "linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                  Policy
                </span>
              </h1>

              <p className="text-on-surface-variant text-base lg:text-lg max-w-xl leading-relaxed">
                We are committed to maintaining your trust. This policy outlines exactly how we handle your data — with full transparency and no hidden practices.
              </p>
            </div>

            {/* Shield visual */}
            <div className="shrink-0">
              <div className="inline-flex flex-col gap-1.5 p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/20 backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-secondary text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>shield_lock</span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-on-surface">Data Protection</p>
                    <p className="text-[10px] font-mono text-on-surface-variant/40 uppercase tracking-wide">AES-256 · TLS 1.3</p>
                  </div>
                </div>
                <div className="pt-2 mt-1 border-t border-outline-variant/20 grid grid-cols-2 gap-x-6 gap-y-1">
                  {[["No Ads", "block"], ["No Tracking", "visibility_off"], ["Your Data", "lock"], ["GDPR Ready", "verified"]].map(([label, icon]) => (
                    <div key={label} className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[11px] text-secondary/60" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                      <span className="text-[10px] font-mono text-on-surface-variant/50 uppercase tracking-wide">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-px"
          style={{ background: "linear-gradient(90deg, transparent 0%, rgba(80,215,240,0.2) 40%, rgba(220,200,255,0.15) 70%, transparent 100%)" }} />
      </section>

      {/* Body */}
      <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 xl:px-8 py-10 lg:py-14">

        {/* Mobile TOC */}
        <div className="lg:hidden mb-8 -mx-4 px-4 overflow-x-auto pb-2">
          <div className="flex gap-2 w-max">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={() => setActive(s.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all ${
                  active === s.id
                    ? s.color === "primary"
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-secondary/10 border-secondary/30 text-secondary"
                    : "bg-surface-container/50 border-outline-variant/20 text-on-surface-variant/60 hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                {" "}
                <span className="uppercase tracking-wide">{s.heading.split(" ").slice(0, 2).join(" ")}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="flex gap-8 xl:gap-12">

          {/* Sidebar */}
          <aside className="hidden lg:block w-[240px] xl:w-[260px] shrink-0">
            <div className="sticky top-24 flex flex-col gap-6">

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-outline-variant/20" />
                <span className="text-[10px] font-mono text-on-surface-variant/30 uppercase tracking-widest">6 Sections</span>
                <div className="h-px flex-1 bg-outline-variant/20" />
              </div>

              <nav className="flex flex-col gap-1">
                {sections.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    onClick={() => setActive(s.id)}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 border ${
                      active === s.id
                        ? s.color === "primary"
                          ? "bg-primary/8 border-primary/20 text-primary"
                          : "bg-secondary/8 border-secondary/20 text-secondary"
                        : "border-transparent text-on-surface-variant/50 hover:text-on-surface hover:bg-surface-container/60 hover:border-outline-variant/20"
                    }`}
                  >
                    <span className={`material-symbols-outlined text-[15px] shrink-0 transition-colors ${
                      active === s.id
                        ? s.color === "primary" ? "text-primary" : "text-secondary"
                        : "text-outline/50"
                    }`} style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                    {" "}
                    <span className="text-[12px] font-semibold uppercase tracking-wide leading-tight">{s.heading}</span>
                    {active === s.id && (
                      <span className={`ml-auto shrink-0 w-1 h-4 rounded-full ${s.color === "primary" ? "bg-primary" : "bg-secondary"}`} />
                    )}
                  </a>
                ))}
              </nav>

              <div className="h-px bg-outline-variant/15" />

              {/* Contact CTA */}
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/20 backdrop-blur-xl">
                <p className="text-[12px] text-on-surface-variant/50 mb-3 leading-relaxed">
                  Privacy questions or data requests?
                </p>
                <Link
                  href="/contact"
                  className="flex items-center justify-center gap-2 w-full py-2 rounded-lg bg-secondary/10 border border-secondary/20 text-secondary text-[12px] font-semibold hover:bg-secondary/15 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">mail</span>
                  Contact Us
                </Link>
              </div>

              <Link href="/terms" className="flex items-center gap-2 text-[11px] text-on-surface-variant/30 hover:text-on-surface-variant/60 transition-colors">
                <span className="material-symbols-outlined text-[13px]">balance</span>
                <span>View Terms of Service</span>
              </Link>
            </div>
          </aside>

          {/* Cards */}
          <div className="flex-1 min-w-0 space-y-5">
            {sections.map((s, i) => (
              <motion.section
                key={s.id}
                id={s.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ delay: i * 0.04, duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
                onViewportEnter={() => setActive(s.id)}
                className="relative group rounded-2xl border border-outline-variant/20 bg-surface-container-low/50 backdrop-blur-xl overflow-hidden scroll-mt-28 hover:border-outline-variant/40 transition-all duration-500"
              >
                {/* Color accent glow */}
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none ${
                  s.color === "primary"
                    ? "bg-gradient-to-br from-primary/4 via-transparent to-transparent"
                    : "bg-gradient-to-br from-secondary/4 via-transparent to-transparent"
                }`} />

                {/* Top accent */}
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: `linear-gradient(90deg, transparent 0%, ${s.color === "primary" ? "rgba(220,200,255,0.15)" : "rgba(80,215,240,0.15)"} 50%, transparent 100%)` }} />

                <div className="relative p-7 lg:p-9">
                  <div className="flex items-start gap-5">
                    {/* Icon */}
                    <div className={`w-11 h-11 lg:w-12 lg:h-12 shrink-0 rounded-xl border flex items-center justify-center mt-0.5 transition-all group-hover:scale-105 ${
                      s.color === "primary"
                        ? "bg-primary/8 border-primary/20"
                        : "bg-secondary/8 border-secondary/20"
                    }`}>
                      <span className={`material-symbols-outlined text-[20px] lg:text-[22px] ${s.color === "primary" ? "text-primary" : "text-secondary"}`}
                        style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h2 className={`text-lg lg:text-xl xl:text-2xl font-bold mb-3 tracking-tight ml-1 ${
                        s.color === "primary" ? "text-on-surface" : "text-on-surface"
                      }`}>{s.heading}</h2>

                      <p className="text-on-surface-variant text-[15px] lg:text-base leading-relaxed">{s.body}</p>

                      {s.bullets && (
                        <ul className="mt-4 space-y-2.5">
                          {s.bullets.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-3">
                              <span className={`material-symbols-outlined text-[16px] shrink-0 mt-0.5 ${s.color === "primary" ? "text-primary/60" : "text-secondary/60"}`}
                                style={{ fontVariationSettings: "'FILL' 1" }}>
                                check_circle
                              </span>
                              <span className="text-[14px] lg:text-[15px] text-on-surface-variant leading-relaxed">{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </motion.section>
            ))}

            {/* Contact footer */}
            <div className="mt-2 p-6 lg:p-8 rounded-2xl bg-secondary/5 border border-secondary/15 backdrop-blur-xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-on-surface mb-1">Need to exercise your data rights?</p>
                  <p className="text-[12px] text-on-surface-variant/50">Email support@lazywizard.app · We respond within 5 business days</p>
                </div>
                <Link
                  href="/contact"
                  className="shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-secondary text-on-secondary font-bold text-sm hover:opacity-90 hover:shadow-[0_0_20px_rgba(80,215,240,0.2)] transition-all"
                >
                  <span className="material-symbols-outlined text-[16px]">mail</span>
                  Contact Support
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 mt-auto border-t border-outline-variant/10 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <Logo className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold text-white">LazyWizard</span>
            <span className="text-xs text-on-surface-variant/30">© {new Date().getFullYear()}</span>
          </div>
          <nav className="flex items-center gap-4 text-[12px] text-on-surface-variant/40">
            <Link href="/pricing" className="hover:text-on-surface transition-colors">Pricing</Link>
            <span className="w-px h-3 bg-outline-variant/30" />
            <Link href="/privacy" className="text-secondary/70 hover:text-secondary transition-colors">Privacy</Link>
            <span className="w-px h-3 bg-outline-variant/30" />
            <Link href="/terms" className="hover:text-on-surface transition-colors">Terms</Link>
            <span className="w-px h-3 bg-outline-variant/30" />
            <Link href="/contact" className="hover:text-on-surface transition-colors">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
