"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";

function ResendForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errMsg, setErrMsg] = useState("");

  const handleResend = async () => {
    if (!email) return;
    setState("sending");
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setState("sent");
      } else {
        setErrMsg(data.error || "Failed to resend.");
        setState("error");
      }
    } catch {
      setErrMsg("Request failed. Please try again.");
      setState("error");
    }
  };

  if (state === "sent") {
    return (
      <div className="mt-5 p-3 rounded-xl bg-emerald-400/10 border border-emerald-400/20 text-emerald-400 text-sm">
        New link sent! Check your inbox (and spam folder).
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-3">
      <p className="text-xs text-on-surface-variant/60">Enter your email to receive a new link:</p>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="w-full bg-surface-container-high/50 border border-white/[0.08] rounded-xl px-4 py-3 text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-colors text-sm"
      />
      {state === "error" && (
        <p className="text-xs text-red-400">{errMsg}</p>
      )}
      <button
        onClick={handleResend}
        disabled={!email || state === "sending"}
        className="w-full py-3 px-4 rounded-xl bg-surface-container-high border border-white/[0.08] text-on-surface font-semibold text-sm hover:bg-surface-container-highest transition-all disabled:opacity-50"
      >
        {state === "sending" ? "Sending…" : "Resend Verification Email"}
      </button>
    </div>
  );
}

function VerifyContent() {
  const params = useSearchParams();
  const success = params.get("success");
  const error = params.get("error");

  const key = success ? "success" : error || "pending";

  const card = {
    success: {
      icon: "check_circle", color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20",
      title: "Email Verified!",
      body: "Your account is now active. You can sign in and start using LazyWizard.",
      cta: { label: "Sign In Now", href: "/login" },
      showResend: false,
    },
    expired: {
      icon: "schedule", color: "text-amber-400", bg: "bg-amber-400/10 border-amber-400/20",
      title: "Link Expired",
      body: "This link expired after 24 hours. Enter your email below to get a fresh one.",
      cta: null,
      showResend: true,
    },
    invalid: {
      icon: "error", color: "text-red-400", bg: "bg-red-400/10 border-red-400/20",
      title: "Invalid Link",
      body: "This link is invalid or has already been used. Enter your email to get a new one.",
      cta: null,
      showResend: true,
    },
    missing: {
      icon: "link_off", color: "text-red-400", bg: "bg-red-400/10 border-red-400/20",
      title: "Missing Token",
      body: "No verification token in this link. Please use the link from your email.",
      cta: { label: "Go to Login", href: "/login" },
      showResend: false,
    },
    pending: {
      icon: "mark_email_unread", color: "text-primary", bg: "bg-primary/10 border-primary/20",
      title: "Check Your Inbox",
      body: "We sent a verification link to your email. Click it to activate your account. Check your spam folder too.",
      cta: { label: "Go to Login", href: "/login" },
      showResend: false,
    },
  } as const;

  const state = (card as any)[key] ?? card.pending;

  return (
    <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center px-4">
      <div className="absolute w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(110,56,255,0.1)_0%,transparent_70%)] rounded-full -top-[100px] left-[10%] pointer-events-none" />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="relative">
          <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-violet-500 to-blue-500 opacity-50" />
          <div className="relative glass-panel rounded-2xl p-8 md:p-10 text-center">
            <div className={`inline-flex w-16 h-16 rounded-2xl border items-center justify-center mx-auto mb-6 ${state.bg}`}>
              <span className={`material-symbols-outlined text-3xl ${state.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                {state.icon}
              </span>
            </div>

            <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface mb-3">
              {state.title}
            </h1>
            <p className="text-on-surface-variant text-sm leading-relaxed">{state.body}</p>

            {state.showResend && <ResendForm />}

            {state.cta && (
              <Link
                href={state.cta.href}
                className="inline-block w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold hover:opacity-90 transition-opacity mt-6"
              >
                {state.cta.label}
              </Link>
            )}

            {state.showResend && (
              <Link href="/login" className="block mt-3 text-xs text-on-surface-variant/50 hover:text-on-surface transition-colors">
                Back to login
              </Link>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0b0f19]" />}>
      <VerifyContent />
    </Suspense>
  );
}
