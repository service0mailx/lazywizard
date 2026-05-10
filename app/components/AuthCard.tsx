"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";

interface AuthCardProps {
  mode: "login" | "signup";
  onSubmit: (data: { name?: string; email: string; password: string }) => void;
  error?: string;
  loading?: boolean;
}

export function AuthCard({ mode, onSubmit, error, loading }: AuthCardProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, email, password });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md relative z-10"
    >
      {/* Gradient border wrapper */}
      <div className="relative">
        <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-violet-500 to-blue-500 opacity-60" />
        <div className="relative glass-panel rounded-2xl p-8 md:p-10">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-600/20 border border-violet-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-violet-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-violet-400 text-3xl relative">
                {mode === "login" ? "login" : "person_add"}
              </span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface mb-2">
              {mode === "login" ? "Welcome Back" : "Create Account"}
            </h1>
            <p className="text-on-surface-variant text-sm">
              {mode === "login"
                ? "Sign in to access your AI tools"
                : "Start with 5 free daily uses"}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface-container-high/50 border border-white/[0.08] rounded-xl px-4 py-3 text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-colors"
                  placeholder="Your name"
                />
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

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-on-surface-variant">
                  Password
                </label>
                {mode === "login" && (
                  <Link href="/forgot-password" className="text-xs text-secondary hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity active:scale-95 disabled:opacity-50 shadow-lg shadow-violet-500/20"
            >
              {loading ? (
                <span className="material-symbols-outlined animate-spin">progress_activity</span>
              ) : mode === "login" ? (
                "Sign In"
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-on-surface-variant">
            {mode === "login" ? (
              <>
                Don&apos;t have an account?{" "}
                <Link href="/signup" className="text-violet-400 hover:underline font-medium">
                  Sign up free
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link href="/login" className="text-violet-400 hover:underline font-medium">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
