"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { AuthCard } from "../../components/AuthCard";

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const handleSubmit = async (data: { email: string; password: string }) => {
    setLoading(true);
    setError("");
    setUnverifiedEmail("");
    setResendState("idle");

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email: data.email,
        password: data.password,
        callbackUrl,
      });

      if (!result || result.ok === false || result.error) {
        const errCode = result?.error ?? "CredentialsSignin";
        if (errCode === "CredentialsSignin") {
          setError("Invalid email or password");
        } else if (errCode === "ACCOUNT_SUSPENDED") {
          setError("Your account has been suspended. Contact support.");
        } else if (errCode === "EMAIL_NOT_VERIFIED") {
          setUnverifiedEmail(data.email);
        } else {
          setError("Login failed. Please try again.");
        }
        setLoading(false);
        return;
      }

      window.location.href = result.url ?? callbackUrl;
    } catch (e: any) {
      const msg = e?.message ?? "";
      if (msg.includes("ACCOUNT_SUSPENDED")) {
        setError("Your account has been suspended. Contact support.");
      } else if (msg.includes("EMAIL_NOT_VERIFIED")) {
        setUnverifiedEmail("");
        setError("Please verify your email first.");
      } else if (msg.includes("CredentialsSignin") || msg.includes("credentials")) {
        setError("Invalid email or password");
      } else {
        setError("Login failed. Please try again.");
      }
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendState("sending");
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: unverifiedEmail }),
      });
      setResendState(res.ok ? "sent" : "error");
    } catch {
      setResendState("error");
    }
  };

  if (unverifiedEmail) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative z-10">
        <div className="relative">
          <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-violet-500 to-blue-500 opacity-60" />
          <div className="relative glass-panel rounded-2xl p-8 md:p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center mx-auto mb-5">
              <span className="material-symbols-outlined text-amber-400 text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>mark_email_unread</span>
            </div>
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-on-surface mb-2">Email Not Verified</h2>
            <p className="text-on-surface-variant text-sm mb-1">
              You need to verify <span className="text-on-surface font-medium">{unverifiedEmail}</span> before signing in.
            </p>
            <p className="text-on-surface-variant/60 text-xs mb-6">Check your inbox for the original link, or resend below.</p>

            {resendState === "sent" ? (
              <div className="p-3 rounded-xl bg-emerald-400/10 border border-emerald-400/20 text-emerald-400 text-sm mb-4">
                New verification link sent! Check your inbox.
              </div>
            ) : resendState === "error" ? (
              <div className="p-3 rounded-xl bg-red-400/10 border border-red-400/20 text-red-400 text-sm mb-4">
                Failed to resend. Please try again or contact support.
              </div>
            ) : null}

            <button
              onClick={handleResend}
              disabled={resendState === "sending" || resendState === "sent"}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 mb-3"
            >
              {resendState === "sending" ? "Sending…" : resendState === "sent" ? "Email Sent ✓" : "Resend Verification Email"}
            </button>
            <button
              onClick={() => { setUnverifiedEmail(""); setResendState("idle"); }}
              className="w-full py-2.5 px-4 rounded-xl bg-surface-container-high text-on-surface-variant text-sm font-medium hover:text-on-surface transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <AuthCard mode="login" onSubmit={handleSubmit} error={error} loading={loading} />
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#0b0f19] text-white flex items-center justify-center relative overflow-hidden px-4">
      {/* Background glow orbs */}
      <div className="absolute w-[600px] h-[600px] bg-[radial-gradient(circle,rgba(110,56,255,0.12)_0%,transparent_70%)] rounded-full -top-[200px] -left-[200px] pointer-events-none" />
      <div className="absolute w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(66,133,244,0.08)_0%,transparent_70%)] rounded-full top-[20%] -right-[200px] pointer-events-none" />
      <div className="absolute w-[400px] h-[400px] bg-[radial-gradient(circle,rgba(110,56,255,0.08)_0%,transparent_70%)] rounded-full -bottom-[200px] left-[10%] pointer-events-none" />

      {/* Back to home */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute top-6 left-6 z-10"
      >
        <Link
          href="/"
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm font-medium"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to Home
        </Link>
      </motion.div>

      <Suspense fallback={
        <div className="glass-panel rounded-2xl p-8 md:p-10">
          <div className="flex items-center justify-center">
            <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
          </div>
        </div>
      }>
        <LoginForm />
      </Suspense>
    </div>
  );
}
