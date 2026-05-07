"use client";

import { motion } from "framer-motion";

export function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-4 px-6 py-5"
    >
      <div className="h-9 w-9 rounded-xl shrink-0 flex items-center justify-center bg-secondary/20 text-secondary border border-secondary/20"
      >
        <span className="material-symbols-outlined text-[20px]">smart_toy</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                delay: i * 0.2,
              }}
              className="w-2 h-2 rounded-full bg-secondary"
            />
          ))}
        </div>
        <span className="text-sm text-secondary">Thinking...</span>
      </div>
    </motion.div>
  );
}
