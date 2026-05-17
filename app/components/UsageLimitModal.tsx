"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

interface UsageLimitModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UsageLimitModal({ isOpen, onClose }: UsageLimitModalProps) {
  const pathname = usePathname();
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const callbackUrl = encodeURIComponent(pathname);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative glass-panel rounded-2xl p-8 max-w-md w-full mx-4"
          >
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                <span className="material-symbols-outlined text-primary text-3xl">
                  lock
                </span>
              </div>

              <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-on-surface mb-2">
                Daily Limit Reached
              </h2>
              <p className="text-on-surface-variant text-sm mb-6">
                {isAuthenticated
                  ? "You\u2019ve used all your daily uses. Upgrade to Pro for more access."
                  : "You\u2019ve used all your free uses today. Create a free account for 5 more daily uses, or upgrade for unlimited access."}
              </p>

              <div className="space-y-3">
                {!isAuthenticated && (
                  <Link
                    href={`/signup?callbackUrl=${callbackUrl}`}
                    className="block w-full py-3 px-4 rounded-xl bg-primary text-on-primary font-semibold text-center hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95"
                  >
                    Create Free Account
                  </Link>
                )}

                <Link
                  href={isAuthenticated ? "/billing" : "/pricing"}
                  className={`block w-full py-3 px-4 rounded-xl font-semibold text-center transition-all ${
                    isAuthenticated
                      ? "bg-primary text-on-primary hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] active:scale-95"
                      : "bg-secondary/10 border border-secondary/25 text-secondary hover:bg-secondary/20"
                  }`}
                >
                  Upgrade to Pro
                </Link>

                <button
                  onClick={onClose}
                  className="w-full py-2 text-on-surface-variant text-sm hover:text-on-surface transition-colors"
                >
                  Maybe Later
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
