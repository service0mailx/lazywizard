"use client";

import { motion, AnimatePresence } from "framer-motion";

interface UsageBadgeProps {
  remaining: number;
  limit: number;
  visible: boolean;
}

export function UsageBadge({ remaining, limit, visible }: UsageBadgeProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.9 }}
          transition={{ duration: 0.3 }}
          className="fixed bottom-6 right-6 z-50"
        >
          <div className="glass-panel rounded-full px-4 py-2 flex items-center gap-2 shadow-lg">
            <span className="material-symbols-outlined text-secondary text-[18px]">
              bolt
            </span>
            <span className="text-sm font-medium text-on-surface">
              {remaining} free {remaining === 1 ? "use" : "uses"} left today
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
