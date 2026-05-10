"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";

export default function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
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

  if (!token) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass-panel rounded-2xl p-8 md:p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-destructive text-3xl">error</span>
          </div>
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface mb-2">
            Invalid Link
          </h1>
          <p className="text-on-surface-variant text-sm mb-6">
            This password reset link is invalid or has expired.
          </p>
          <Link
            href="/forgot-password"
            className="inline-block px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-violet-500/20"
          >
            Request New Link
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md relative z-10"
    >
      <div className="glass-panel rounded-2xl p-8 md:p-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-600/20 border border-violet-500/20 flex items-center justify-center mx-auto mb-4 relative">
            <div className="absolute inset-0 bg-violet-500 rounded-2xl blur-xl opacity-10" />
            <span className="material-symbols-outlined text-violet-400 text-3xl relative">lock_open</span>
          </div>
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface mb-2">
            Reset Password
          </h1>
          <p className="text-on-surface-variant text-sm">
            Enter your new password below
          </p>
        </div>

        {submitted ? (
          <div className="text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-green-400 text-3xl">check_circle</span>
            </div>
            <p className="text-on-surface font-medium">Password updated</p>
            <p className="text-on-surface-variant text-sm">
              Your password has been reset successfully.
            </p>
            <Link
              href="/login"
              className="inline-block mt-2 text-violet-400 hover:underline font-medium text-sm"
            >
              Sign in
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
                New Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full bg-surface-container-high/50 border border-white/[0.08] rounded-xl px-4 py-3 text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-colors"
                placeholder="Min 8 characters"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={8}
                className="w-full bg-surface-container-high/50 border border-white/[0.08] rounded-xl px-4 py-3 text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-colors"
                placeholder="Repeat password"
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
                "Update Password"
              )}
            </button>
          </form>
        )}
      </div>
    </motion.div>
  );
}
