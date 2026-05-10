"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }

      setSubmitted(true);
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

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

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass-panel rounded-2xl p-8 md:p-10">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-600/20 border border-violet-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-violet-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-violet-400 text-3xl relative">lock_reset</span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface mb-2">
              Recover Password
            </h1>
            <p className="text-on-surface-variant text-sm">
              Enter your email and we&apos;ll send you reset instructions
            </p>
          </div>

          {submitted ? (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-violet-400 text-3xl">mail</span>
              </div>
              <p className="text-on-surface font-medium">Check your inbox</p>
              <p className="text-on-surface-variant text-sm">
                If an account exists for {email}, you will receive password reset instructions.
              </p>
              <Link
                href="/login"
                className="inline-block mt-2 text-violet-400 hover:underline font-medium text-sm"
              >
                Back to login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-surface-container-high/50 border border-white/[0.08] rounded-xl px-4 py-3 text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-colors"
                  placeholder="you@example.com"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity active:scale-95 disabled:opacity-50 shadow-lg shadow-violet-500/20"
              >
                {loading ? (
                  <span className="material-symbols-outlined animate-spin">progress_activity</span>
                ) : (
                  "Send Reset Link"
                )}
              </button>

              <div className="text-center text-sm text-on-surface-variant">
                Remember your password?{" "}
                <Link href="/login" className="text-violet-400 hover:underline font-medium">
                  Sign in
                </Link>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
