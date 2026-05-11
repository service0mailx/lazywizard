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

  const handleSubmit = async (data: { email: string; password: string }) => {
    setLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email: data.email,
        password: data.password,
        callbackUrl,
      });

      if (result?.error) {
        if (result.error === "CredentialsSignin") {
          setError("Invalid email or password");
        } else if (result.error === "ACCOUNT_SUSPENDED") {
          setError("Your account has been suspended. Contact support.");
        } else {
          setError(result.error);
        }
        setLoading(false);
        return;
      }

      window.location.href = callbackUrl;
    } catch (e: any) {
      console.error("Login error:", e);
      setError(e?.message || "An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  };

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
