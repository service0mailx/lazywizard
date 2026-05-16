"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "../components/Logo";

const sections = [
  {
    id: "acceptance",
    num: "01",
    icon: "handshake",
    color: "primary",
    heading: "Acceptance",
    body: "By accessing or using AI Vault you agree to be bound by these Terms. If you disagree, do not use the Service. We may update these Terms at any time — material changes will be communicated via email (if you have an account) or a site notice. Continued use after changes constitutes acceptance.",
  },
  {
    id: "eligibility",
    num: "02",
    icon: "verified_user",
    color: "secondary",
    heading: "Eligibility",
    body: "You must be at least 13 years old to use AI Vault. By using the Service you confirm you meet this requirement. Users aged 13–18 require parental consent. You may not use the Service if it is prohibited by law in your jurisdiction.",
  },
  {
    id: "accounts",
    num: "03",
    icon: "manage_accounts",
    color: "primary",
    heading: "Accounts & Usage Limits",
    body: "Free accounts receive a daily usage quota that resets at midnight UTC. Pro plans (monthly subscription) raise the limit. Lifetime plans grant unlimited usage permanently, subject to fair use. Creating multiple accounts to bypass limits is prohibited and grounds for immediate suspension.",
  },
  {
    id: "acceptable-use",
    num: "04",
    icon: "policy",
    color: "secondary",
    heading: "Acceptable Use",
    body: "You agree not to use AI Vault to generate illegal content, harassment, malware, or content infringing intellectual property. You are responsible for all outputs you generate, download, or share. High-volume automated usage without prior written approval is prohibited. Violations may result in immediate suspension without refund.",
  },
  {
    id: "payments",
    num: "05",
    icon: "payments",
    color: "primary",
    heading: "Payments & Refunds",
    body: "All payments are processed by Stripe. Pro plans auto-renew monthly — cancel any time from the Billing page with access continuing until the end of the paid period. Lifetime is a one-time charge. Refunds are available within 7 days of initial purchase if the Service is materially not as described. Contact support@aivault.app to request one.",
  },
  {
    id: "liability",
    num: "06",
    icon: "gavel",
    color: "secondary",
    heading: "Limitation of Liability",
    body: "AI Vault is provided AS IS without warranties of any kind. We are not liable for indirect, incidental, or consequential damages arising from your use of the Service. AI-generated outputs may be inaccurate — always verify before relying on them professionally, legally, or medically. Our total liability shall not exceed the amount you paid us in the 12 months preceding the claim.",
  },
];

export default function TermsPage() {
  const [active, setActive] = useState(sections[0].id);

  return (
    <div className="min-h-screen bg-[#0b0f19] text-white flex flex-col">
      <div className="fixed top-[-20%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-[radial-gradient(circle,rgba(66,133,244,0.04)_0%,transparent_70%)] pointer-events-none z-0" />

      {/* Header */}
      <header className="sticky top-0 w-full z-50 bg-[#0b0f19]/80 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-gray-400 hover:text-blue-400 transition-colors group">
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-blue-500/50 group-hover:bg-blue-500/5 transition-all">
              <span className="material-symbols-outlined text-lg group-hover:-translate-x-0.5 transition-transform">arrow_back</span>
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest hidden sm:block">Back</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-blue-400 text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>balance</span>
            <Link href="/" className="flex items-center gap-1.5">
              <Logo className="w-6 h-6" />
              <span className="font-bold text-lg tracking-tight text-white">AIVault</span>
            </Link>
          </div>
          <div className="w-20 hidden sm:block" />
        </div>
      </header>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 md:px-6 py-10 md:py-16 flex flex-col md:flex-row gap-10">

        {/* Sticky TOC sidebar */}
        <aside className="w-full md:w-64 shrink-0 hidden md:block">
          <div className="sticky top-28 flex flex-col gap-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-1 tracking-tight">Terms</h1>
              <p className="text-sm text-blue-400 font-medium">Effective: May 2026</p>
            </div>
            <nav className="flex flex-col gap-0.5 border-l border-white/[0.08] pl-4">
              {sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={() => setActive(s.id)}
                  className={`py-2 text-sm transition-colors duration-200 ${
                    active === s.id
                      ? "text-blue-400 font-semibold border-l-2 border-blue-400 -ml-[17px] pl-4"
                      : "text-gray-500 hover:text-white"
                  }`}
                >
                  {s.heading}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        {/* Mobile header */}
        <div className="md:hidden mb-6">
          <h1 className="text-3xl font-extrabold text-white mb-1">Terms of Service</h1>
          <p className="text-sm text-blue-400">Effective: May 2026</p>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5">
          {sections.map((s, i) => (
            <motion.article
              key={s.id}
              id={s.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              onViewportEnter={() => setActive(s.id)}
              className={`bg-[rgba(20,26,40,0.7)] border rounded-2xl p-7 relative overflow-hidden group scroll-mt-28 transition-colors duration-500 ${
                s.color === "primary"
                  ? "border-white/[0.08] hover:border-violet-500/30"
                  : "border-white/[0.08] hover:border-blue-500/30"
              }`}
            >
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none ${
                s.color === "primary"
                  ? "bg-gradient-to-br from-violet-500/5 to-transparent"
                  : "bg-gradient-to-br from-blue-500/5 to-transparent"
              }`} />
              <div className="flex items-start gap-5 relative z-10">
                <div className={`w-11 h-11 shrink-0 rounded-xl border flex items-center justify-center transition-shadow ${
                  s.color === "primary"
                    ? "bg-white/[0.04] border-white/10 text-violet-400 group-hover:shadow-[0_0_20px_rgba(139,92,246,0.15)]"
                    : "bg-white/[0.04] border-white/10 text-blue-400 group-hover:shadow-[0_0_20px_rgba(59,130,246,0.15)]"
                }`}>
                  <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-3">
                    <span className={`text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                      s.color === "primary"
                        ? "bg-violet-500/10 border-violet-500/20 text-violet-400"
                        : "bg-blue-500/10 border-blue-500/20 text-blue-400"
                    }`}>{s.num}</span>
                    <h2 className="text-lg font-bold text-white">{s.heading}</h2>
                  </div>
                  <p className="text-gray-400 text-sm leading-relaxed">{s.body}</p>
                </div>
              </div>
            </motion.article>
          ))}

          <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between">
            <span className="text-xs text-gray-600 uppercase tracking-wider">Questions about these terms?</span>
            <Link href="/contact" className="px-5 py-2 rounded-full bg-blue-500 text-white text-xs font-bold hover:bg-blue-400 hover:shadow-[0_0_15px_rgba(59,130,246,0.4)] transition-all">
              Contact Us
            </Link>
          </div>
        </div>
      </main>

      <footer className="w-full py-5 z-10 border-t border-white/[0.05] mt-auto">
        <div className="flex items-center justify-center gap-5 text-xs text-gray-600">
          <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
          <Link href="/terms" className="text-white">Terms</Link>
          <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
        </div>
      </footer>
    </div>
  );
}
