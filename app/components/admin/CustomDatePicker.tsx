"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface CustomDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function CustomDatePicker({ value, onChange, className = "" }: CustomDatePickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const date = value ? new Date(value + "T00:00:00") : null;
  const [viewYear, setViewYear] = useState(date ? date.getFullYear() : new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(date ? date.getMonth() : new Date().getMonth());

  useEffect(() => {
    if (date) {
      setViewYear(date.getFullYear());
      setViewMonth(date.getMonth());
    }
  }, [value]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();

  const handleSelectDay = (day: number) => {
    const mm = String(viewMonth + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    onChange(`${viewYear}-${mm}-${dd}`);
    setOpen(false);
  };

  const handleClear = () => {
    onChange("");
    setOpen(false);
  };

  const displayValue = date
    ? `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
    : "";

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2 bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-on-surface focus:outline-none focus:border-secondary/50 transition-all"
      >
        <span className={displayValue ? "" : "text-outline-variant"}>
          {displayValue || "—"}
        </span>
        <span className="material-symbols-outlined text-[14px] text-on-surface-variant">
          calendar_today
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 mt-1 w-[260px] bg-surface-container-high border border-white/[0.08] rounded-xl shadow-xl overflow-hidden p-3"
          >
            {/* Month / Year Nav */}
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 0) {
                    setViewMonth(11);
                    setViewYear((y) => y - 1);
                  } else {
                    setViewMonth((m) => m - 1);
                  }
                }}
                className="p-1 rounded-md hover:bg-white/[0.04] text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
              <span className="text-xs font-medium text-on-surface">
                {MONTHS[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 11) {
                    setViewMonth(0);
                    setViewYear((y) => y + 1);
                  } else {
                    setViewMonth((m) => m + 1);
                  }
                }}
                className="p-1 rounded-md hover:bg-white/[0.04] text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>

            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-0.5 mb-1">
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <div
                  key={i}
                  className="text-[10px] text-center text-on-surface-variant font-medium py-1"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7 gap-0.5">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const isSelected =
                  date &&
                  date.getDate() === day &&
                  date.getMonth() === viewMonth &&
                  date.getFullYear() === viewYear;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleSelectDay(day)}
                    className={`text-[11px] py-1.5 rounded-md transition-colors ${
                      isSelected
                        ? "bg-primary text-on-primary font-medium"
                        : "text-on-surface hover:bg-white/[0.04]"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Clear */}
            <div className="mt-2 pt-2 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={handleClear}
                className="w-full text-center text-[11px] text-error hover:text-error/80 py-1 transition-colors"
              >
                Clear date
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
