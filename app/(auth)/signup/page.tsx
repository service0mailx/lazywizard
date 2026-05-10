"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { AuthCard } from "../../components/AuthCard";

function SignupForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/user";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (data: { name?: string; email: string; password: string }) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        setError(result.error || "Failed to create account");
        setLoading(false);
        return;
      }

      const csrfRes = await fetch("/api/auth/csrf");
      const { csrfToken } = await csrfRes.json();

      const body = new URLSearchParams();
      body.append("email", data.email);
      body.append("password", data.password);
      body.append("csrfToken", csrfToken);
      body.append("callbackUrl", callbackUrl);

      const signInRes = await fetch("/api/auth/callback/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });

      if (signInRes.url.includes("error=")) {
        setError("Account created but sign-in failed. Please log in manually.");
        setLoading(false);
        return;
      }

      window.location.href = callbackUrl;
    } catch (e) {
      setError("An unexpected error occurred");
      setLoading(false);
    }
  };

  return (
    <AuthCard mode="signup" onSubmit={handleSubmit} error={error} loading={loading} />
  );
}

export default function SignupPage() {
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
        <SignupForm />
      </Suspense>
    </div>
  );
}
