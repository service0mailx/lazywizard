"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-6 overflow-hidden">
      {/* Background glows */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-1/3 left-1/4 w-80 h-80 bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-lg w-full text-center select-none">
        {/* Big 404 */}
        <div className="relative mb-6 flex items-center justify-center gap-2">
          {["4", "0", "4"].map((char, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 40, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: i * 0.12, type: "spring", stiffness: 200, damping: 16 }}
              className="font-[family-name:var(--font-space-grotesk)] text-[100px] md:text-[140px] font-black leading-none"
              style={{
                background: i === 1
                  ? "linear-gradient(135deg, #7c3aed, #3b82f6)"
                  : "linear-gradient(135deg, rgba(255,255,255,0.15), rgba(255,255,255,0.05))",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {char}
            </motion.span>
          ))}

          {/* Floating icon on the 0 */}
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, type: "spring" }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <motion.span
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              className="material-symbols-outlined text-4xl text-primary/60"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              search_off
            </motion.span>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl md:text-3xl font-bold text-on-surface mb-3">
            Page Not Found
          </h1>
          <p className="text-on-surface-variant max-w-sm mx-auto leading-relaxed mb-8">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="flex flex-col sm:flex-row gap-3 justify-center"
        >
          <button
            onClick={() => router.push("/")}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary/10 border border-primary/20 text-primary font-semibold hover:bg-primary/20 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">home</span>
            Go Home
          </button>
          <button
            onClick={() => router.back()}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-white/10 text-on-surface-variant hover:bg-white/5 hover:border-white/20 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Go Back
          </button>
        </motion.div>

        {/* Decorative grid dots */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-12 flex justify-center gap-2"
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <motion.div
              key={i}
              animate={{ scale: [1, 1.4, 1], opacity: [0.2, 0.6, 0.2] }}
              transition={{ repeat: Infinity, duration: 2, delay: i * 0.3, ease: "easeInOut" }}
              className="w-1.5 h-1.5 rounded-full bg-primary/40"
            />
          ))}
        </motion.div>
      </div>
    </div>
  );
}
