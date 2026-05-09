"use client";

import { motion } from "framer-motion";

export function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-3 md:gap-4 px-4 md:px-6 py-4"
    >
      <div className="h-8 w-8 md:h-9 md:w-9 rounded-xl shrink-0 flex items-center justify-center bg-gradient-to-br from-secondary/20 to-secondary/5 text-secondary border border-secondary/20"
      >
        <span className="material-symbols-outlined text-[18px]">smart_toy</span>
      </div>
      <div className="flex items-center gap-3 pt-1">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{
                scale: [1, 1.3, 1],
                opacity: [0.4, 1, 0.4],
              }}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                delay: i * 0.25,
              }}
              className="w-2 h-2 rounded-full bg-secondary shadow-[0_0_6px_rgba(56,189,248,0.4)]"
            />
          ))}
        </div>
        <span className="text-sm text-secondary font-medium">Thinking...</span>
      </div>
    </motion.div>
  );
}
