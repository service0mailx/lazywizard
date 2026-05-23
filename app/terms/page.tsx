"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "../components/Logo";

const sections = [
  {
    id: "acceptance",
    num: "01",
    icon: "handshake",
    heading: "Acceptance of Terms",
    body: "By accessing or using LazyWizard you agree to be bound by these Terms. If you disagree with any part, do not use the Service. We may update these Terms at any time — material changes will be communicated via email (if you have an account) or a prominent site notice. Continued use after changes constitutes acceptance.",
  },
  {
    id: "eligibility",
    num: "02",
    icon: "verified_user",
    heading: "Eligibility",
    body: "You must be at least 13 years old to use LazyWizard. By using the Service you confirm you meet this requirement. Users aged 13–18 require parental consent. You may not use the Service if doing so would violate any law or regulation in your jurisdiction.",
  },
  {
    id: "accounts",
    num: "03",
    icon: "manage_accounts",
    heading: "Accounts & Usage Limits",
    body: "Free accounts receive a daily usage quota that resets at midnight UTC. Pro plans (monthly subscription) raise that limit significantly. Lifetime plans grant unlimited usage permanently, subject to fair-use policy. Creating multiple accounts to circumvent usage limits is prohibited and grounds for immediate suspension without refund.",
  },
  {
    id: "acceptable-use",
    num: "04",
    icon: "policy",
    heading: "Acceptable Use",
    body: "You agree not to use LazyWizard to generate illegal content, harassment, malware, or content that infringes intellectual property rights. You are solely responsible for all outputs you generate, download, or distribute. High-volume automated usage without prior written approval is strictly prohibited. Violations may result in immediate suspension.",
    bullets: [
      "No illegal, harmful, or harassing content using any LazyWizard tool.",
      "You are responsible for all outputs — do not infringe third-party IP rights.",
      "Automated high-volume usage requires prior written approval from us.",
    ],
  },
  {
    id: "payments",
    num: "05",
    icon: "payments",
    heading: "Payments & Refunds",
    body: "All payments are processed securely by Stripe. Pro plans auto-renew monthly — cancel any time from the Billing page; access continues until the end of the paid period. Lifetime is a one-time charge. Refunds are available within 7 days of initial purchase if the Service is materially not as described. Contact support@lazywizard.app.",
  },
  {
    id: "liability",
    num: "06",
    icon: "gavel",
    heading: "Limitation of Liability",
    body: "LazyWizard is provided AS IS without warranties of any kind. We are not liable for indirect, incidental, or consequential damages arising from use of the Service. AI-generated outputs may be inaccurate — always verify before relying on them professionally, legally, or medically. Our total liability shall not exceed the amount paid in the 12 months preceding the claim.",
  },
];

export default function TermsPage() {
  const [active, setActive] = useState(sections[0].id);
  const [scrolled, setScrolled] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">

      {/* Atmospheric glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-0 left-[20%] w-[600px] h-[600px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(220,200,255,0.05) 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 right-[10%] w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(80,215,240,0.04) 0%, transparent 70%)" }} />
      </div>

      {/* Header */}
      <header className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? "bg-background/90 backdrop-blur-2xl border-b border-outline-variant/20 shadow-[0_1px_0_rgba(255,255,255,0.04)]"
          : "bg-transparent border-b border-transparent"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 h-16 flex items-center justify-between">
          {/* Back */}
          <Link href="/" className="flex items-center gap-2.5 text-on-surface-variant hover:text-primary transition-colors group">
            <div className="w-8 h-8 rounded-lg border border-outline-variant/30 bg-surface-container/60 flex items-center justify-center group-hover:border-primary/40 group-hover:bg-primary/8 transition-all">
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-0.5 transition-transform">arrow_back</span>
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest hidden sm:block">Back</span>
          </Link>

          {/* Logo center */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <Logo className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-base tracking-tight text-on-surface">LazyWizard</span>
          </Link>

          {/* Right badge */}
          <div className="flex items-center gap-2 text-on-surface-variant/40">
            <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>balance</span>
            <span className="text-[11px] font-mono uppercase tracking-widest hidden sm:block">Legal</span>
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
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] font-mono text-primary uppercase tracking-widest">Legal / Terms</span>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container border border-outline-variant/20">
                  <span className="text-[10px] font-mono text-on-surface-variant/50 uppercase tracking-widest">v5.0 · May 2026</span>
                </div>
              </div>

              {/* Title */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tight leading-none mb-4">
                <span className="text-on-surface">Terms of</span>{" "}
                <span style={{ background: "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                  Service
                </span>
              </h1>

              <p className="text-on-surface-variant text-base lg:text-lg max-w-xl leading-relaxed">
                Please read these terms carefully before using the LazyWizard platform. They govern your access and use of all services.
              </p>
            </div>

            {/* Meta block */}
            <div className="lg:text-right shrink-0">
              <div className="inline-flex flex-col gap-1.5 p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/20 backdrop-blur-xl text-left">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[14px] text-primary/60" style={{ fontVariationSettings: "'FILL' 1" }}>calendar_month</span>
                  <span className="text-[11px] font-mono text-on-surface-variant/50 uppercase tracking-wider">Effective Date</span>
                </div>
                <span className="text-sm font-semibold text-on-surface">May 1, 2026</span>
                <div className="mt-1 pt-2 border-t border-outline-variant/20 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[14px] text-secondary/60" style={{ fontVariationSettings: "'FILL' 1" }}>security</span>
                  <span className="text-[10px] font-mono text-on-surface-variant/40 uppercase tracking-wider">6 Sections · Binding Agreement</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative bottom rule */}
        <div className="absolute bottom-0 left-0 right-0 h-px"
          style={{ background: "linear-gradient(90deg, transparent 0%, rgba(220,200,255,0.2) 40%, rgba(80,215,240,0.15) 70%, transparent 100%)" }} />
      </section>

      {/* Body */}
      <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 xl:px-8 py-10 lg:py-14">

        {/* Mobile TOC strip */}
        <div className="lg:hidden mb-8 -mx-4 px-4 overflow-x-auto pb-2">
          <div className="flex gap-2 w-max">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={() => setActive(s.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all ${
                  active === s.id
                    ? "bg-primary/10 border-primary/30 text-primary"
                    : "bg-surface-container/50 border-outline-variant/20 text-on-surface-variant/60 hover:text-on-surface"
                }`}
              >
                <span className="font-mono text-[10px] opacity-60">{s.num}</span>
                <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                {" "}
                <span className="uppercase tracking-wide">{s.heading.split(" ").slice(0, 2).join(" ")}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Two-column */}
        <div className="flex gap-8 xl:gap-12" ref={contentRef}>

          {/* Sidebar */}
          <aside className="hidden lg:block w-[240px] xl:w-[260px] shrink-0">
            <div className="sticky top-24 flex flex-col gap-6">

              {/* Section count */}
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-outline-variant/20" />
                <span className="text-[10px] font-mono text-on-surface-variant/30 uppercase tracking-widest">6 Sections</span>
                <div className="h-px flex-1 bg-outline-variant/20" />
              </div>

              {/* Nav */}
              <nav className="flex flex-col gap-1">
                {sections.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    onClick={() => setActive(s.id)}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 border ${
                      active === s.id
                        ? "bg-primary/8 border-primary/20 text-primary"
                        : "border-transparent text-on-surface-variant/50 hover:text-on-surface hover:bg-surface-container/60 hover:border-outline-variant/20"
                    }`}
                  >
                    <span className={`font-mono text-[11px] font-bold shrink-0 transition-colors ${active === s.id ? "text-primary" : "text-outline/50"}`}>
                      {s.num}
                    </span>
                    <span className="material-symbols-outlined text-[14px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                    {" "}
                    <span className="text-[12px] font-semibold uppercase tracking-wide leading-tight">{s.heading}</span>
                    {active === s.id && (
                      <span className="ml-auto shrink-0 w-1 h-4 rounded-full bg-primary" />
                    )}
                  </a>
                ))}
              </nav>

              {/* Divider */}
              <div className="h-px bg-outline-variant/15" />

              {/* CTA */}
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/20 backdrop-blur-xl">
                <p className="text-[12px] text-on-surface-variant/50 mb-3 leading-relaxed">
                  Questions about these terms or your account?
                </p>
                <Link
                  href="/contact"
                  className="flex items-center justify-center gap-2 w-full py-2 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[12px] font-semibold hover:bg-primary/15 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">help</span>
                  Contact Support
                </Link>
              </div>

              {/* Privacy link */}
              <Link href="/privacy" className="flex items-center gap-2 text-[11px] text-on-surface-variant/30 hover:text-on-surface-variant/60 transition-colors">
                <span className="material-symbols-outlined text-[13px]">shield</span>
                <span>View Privacy Policy</span>
              </Link>
            </div>
          </aside>

          {/* Content */}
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
                className="relative group rounded-2xl border border-outline-variant/20 bg-surface-container-low/50 backdrop-blur-xl overflow-hidden scroll-mt-28 hover:border-primary/20 transition-all duration-500"
              >
                {/* Hover glow */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-secondary/3 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                {/* Top accent bar */}
                <div className="absolute top-0 left-0 right-0 h-[1px]"
                  style={{ background: `linear-gradient(90deg, transparent 0%, rgba(220,200,255,${active === s.id ? 0.25 : 0.08}) 50%, transparent 100%)` }} />

                <div className="relative p-7 lg:p-9">
                  {/* Section header */}
                  <div className="flex items-start gap-5 mb-5">
                    {/* Big number */}
                    <div className="shrink-0 flex flex-col items-center">
                      <span className="font-mono text-5xl lg:text-6xl font-black leading-none"
                        style={{ color: active === s.id ? "rgba(220,200,255,0.15)" : "rgba(255,255,255,0.06)" }}>
                        {s.num}
                      </span>
                    </div>

                    {/* Heading + icon */}
                    <div className="flex-1 min-w-0 pt-1">
                      <div className="flex items-center gap-4 mb-3">
                        <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          active === s.id
                            ? "bg-primary/10 border-primary/25"
                            : "bg-surface-container border-outline-variant/20 group-hover:border-primary/20"
                        }`}>
                          <span className={`material-symbols-outlined text-[16px] transition-colors ${active === s.id ? "text-primary" : "text-on-surface-variant/60"}`}
                            style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                        </div>
                        <h2 className={`text-lg lg:text-xl xl:text-2xl font-bold tracking-tight transition-colors ${
                          active === s.id ? "text-primary" : "text-on-surface"
                        }`}>{s.heading}</h2>
                      </div>

                      {/* Body */}
                      <p className="text-on-surface-variant text-[15px] lg:text-base leading-relaxed">{s.body}</p>

                      {/* Bullets */}
                      {s.bullets && (
                        <ul className="mt-4 space-y-2.5">
                          {s.bullets.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-3">
                              <span className="material-symbols-outlined text-secondary text-[16px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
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

            {/* Acknowledgment footer */}
            <div className="mt-2 p-6 lg:p-8 rounded-2xl bg-primary/5 border border-primary/15 backdrop-blur-xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-on-surface mb-1">By using LazyWizard, you acknowledge and accept these terms.</p>
                  <p className="text-[12px] text-on-surface-variant/50">Last updated May 1, 2026 · Governed by applicable law</p>
                </div>
                <Link
                  href="/"
                  className="shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-sm hover:opacity-90 hover:shadow-[0_0_20px_rgba(220,200,255,0.25)] transition-all"
                >
                  <span className="material-symbols-outlined text-[16px]">home</span>
                  Back to Home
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
            <Link href="/privacy" className="hover:text-on-surface transition-colors">Privacy</Link>
            <span className="w-px h-3 bg-outline-variant/30" />
            <Link href="/terms" className="text-primary/70 hover:text-primary transition-colors">Terms</Link>
            <span className="w-px h-3 bg-outline-variant/30" />
            <Link href="/contact" className="hover:text-on-surface transition-colors">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
