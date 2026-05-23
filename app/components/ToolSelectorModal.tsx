"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Tool {
  id: string;
  name: string;
  description: string;
  icon: string;
  gradient: string;
}

interface ToolSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  tools: Tool[];
  selectedTool: string;
  onSelect: (toolId: string) => void;
}

export function ToolSelectorModal({
  isOpen,
  onClose,
  tools,
  selectedTool,
  onSelect,
}: ToolSelectorModalProps) {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex flex-col justify-end"
          onClick={onClose}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 350, damping: 32 }}
            className="relative w-full max-h-[85vh] overflow-y-auto bg-[#111827]/95 backdrop-blur-xl rounded-t-[24px] border-t border-white/10 shadow-[0_-8px_40px_rgba(0,0,0,0.5)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle bar */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-2 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Choose a Tool
                </h2>
                <p className="text-sm text-gray-400 mt-0.5">
                  Select what you want LazyWizard to do.
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Tool List */}
            <div className="px-5 pb-8 space-y-2">
              {tools.map((tool) => {
                const isSelected = selectedTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    onClick={() => {
                      onSelect(tool.id);
                      onClose();
                    }}
                    className={`w-full text-left rounded-2xl p-4 transition-all duration-200 border ${
                      isSelected
                        ? "bg-violet-500/10 border-violet-500/30 shadow-[0_0_20px_rgba(110,56,255,0.15)]"
                        : "bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06] hover:border-white/10"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl bg-gradient-to-br ${tool.gradient} flex items-center justify-center shrink-0`}
                      >
                        <span className="material-symbols-outlined text-white text-[20px]">
                          {tool.icon}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white text-[15px]">
                            {tool.name}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-400 border border-violet-500/20">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-400 mt-0.5 truncate">
                          {tool.description}
                        </p>
                      </div>
                      <span
                        className={`material-symbols-outlined text-[20px] shrink-0 transition-colors ${
                          isSelected ? "text-violet-400" : "text-gray-600"
                        }`}
                      >
                        {isSelected ? "check_circle" : "chevron_right"}
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Cancel button */}
              <button
                onClick={onClose}
                className="w-full py-3.5 rounded-2xl border border-white/10 text-gray-400 font-semibold text-sm hover:bg-white/5 hover:text-white transition-colors mt-2"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
