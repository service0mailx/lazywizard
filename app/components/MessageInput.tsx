"use client";

import { useState, useRef, KeyboardEvent } from "react";

interface MessageInputProps {
  onSend: (message: string) => void;
  onAction?: (action: string, payload?: any) => void;
  isLoading: boolean;
}

export function MessageInput({ onSend, onAction, isLoading }: MessageInputProps) {
  const [input, setInput] = useState("");
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = () => {
    if (!input.trim() || isLoading) return;
    onSend(input.trim());
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = () => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }
  };

  const handleSearchSubmit = () => {
    if (!searchQuery.trim()) return;
    onAction?.("search", searchQuery.trim());
    setSearchMode(false);
    setSearchQuery("");
  };

  const actionButtons = [
    { type: "image", icon: "image", label: "Image" },
    { type: "upload", icon: "upload_file", label: "Upload PDF" },
    { type: "search", icon: "search", label: "Search" },
    { type: "youtube", icon: "smart_display", label: "Media" },
  ];

  return (
    <div className="border-t border-white/[0.06] bg-surface-container-low/60 backdrop-blur-xl px-4 md:px-6 py-4">
      <div className="mx-auto max-w-3xl">
        {/* Inline search input */}
        {searchMode && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-secondary/20 bg-secondary/5 px-3 py-2.5">
            <span className="material-symbols-outlined text-secondary text-[20px]">search</span>
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearchSubmit()}
              placeholder="Search the web..."
              className="flex-1 bg-transparent text-on-surface placeholder:text-outline-variant text-sm outline-none"
            />
            <button
              onClick={handleSearchSubmit}
              disabled={!searchQuery.trim() || isLoading}
              className="px-3 py-1.5 rounded-lg btn btn-secondary text-xs"
            >
              Search
            </button>
            <button
              onClick={() => { setSearchMode(false); setSearchQuery(""); }}
              className="p-1.5 rounded-lg hover:bg-white/5 text-on-surface-variant transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        )}

        <div className="relative flex items-end gap-2 rounded-2xl border border-white/[0.08] bg-surface-container/60 p-2 focus-within:border-secondary/40 focus-within:shadow-[0_0_20px_rgba(56,189,248,0.1)] transition-all duration-300">
          <div className="flex gap-0.5 shrink-0 pb-1">
            {actionButtons.map((btn) => (
              <button
                key={btn.type}
                onClick={() => {
                  if (btn.type === "image") {
                    onAction?.("navigate", "/image");
                  } else if (btn.type === "youtube") {
                    onAction?.("navigate", "/transcript");
                  } else if (btn.type === "search") {
                    setSearchMode(true);
                  } else if (btn.type === "upload") {
                    fileInputRef.current?.click();
                  }
                }}
                disabled={isLoading}
                className="h-9 w-9 rounded-xl flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-white/[0.06] transition-all duration-200 disabled:opacity-40"
                title={btn.label}
              >
                <span className="material-symbols-outlined text-[20px]">{btn.icon}</span>
              </button>
            ))}
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onAction?.("upload", file);
              }
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
          />

          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              handleInput();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything..."
            className="min-h-[40px] max-h-[200px] flex-1 w-full min-w-0 resize-none bg-transparent border-0 outline-none px-2 py-2.5 text-on-surface placeholder:text-outline-variant text-base leading-relaxed"
            disabled={isLoading}
          />

          <button
            onClick={handleSubmit}
            disabled={!input.trim() || isLoading}
            className="shrink-0 h-9 w-9 rounded-xl btn btn-primary flex items-center justify-center disabled:opacity-30"
            aria-label="Send message"
          >
            <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              arrow_upward
            </span>
          </button>
        </div>
        <p className="text-xs text-on-surface-variant/60 text-center mt-2">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
