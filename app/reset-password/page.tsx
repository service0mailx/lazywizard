"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import ResetPasswordForm from "./ResetPasswordForm";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  return <ResetPasswordForm token={token} />;
}

export default function ResetPasswordPage() {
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

      <Suspense
        fallback={
          <div className="glass-panel rounded-2xl p-8 md:p-10">
            <div className="flex items-center justify-center">
              <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
            </div>
          </div>
        }
      >
        <ResetPasswordContent />
      </Suspense>
    </div>
  );
}
