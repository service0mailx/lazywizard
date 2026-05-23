"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "./CodeBlock";
import type { Message } from "../hooks/useChat";

interface ChatMessageProps {
  message: Message;
  index: number;
}

export function ChatMessage({ message, index }: ChatMessageProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.3) }}
      className={`group flex gap-3 md:gap-4 px-3 md:px-6 py-4 md:py-5 w-full max-w-full overflow-hidden ${
        isUser ? "flex-row-reverse" : ""
      }`}
    >
      {/* Avatar */}
      <div
        className={`h-9 w-9 rounded-xl shrink-0 flex items-center justify-center ${
          isUser
            ? "bg-primary/20 text-primary border border-primary/30"
            : "bg-secondary/10 text-secondary border border-secondary/20 shadow-[0_0_12px_rgba(86,220,245,0.15)]"
        }`}
      >
        <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
          {isUser ? "person" : "smart_toy"}
        </span>
      </div>

      {/* Bubble */}
      <div className={`flex-1 min-w-0 max-w-[85%] ${isUser ? "flex flex-col items-end" : ""}`}>
        <div
          className={`relative rounded-2xl px-4 py-3 ${
            isUser
              ? "bg-primary/10 border border-primary/20 rounded-tr-none"
              : "bg-surface-container/50 border border-white/[0.07] rounded-tl-none backdrop-blur-sm"
          }`}
        >
          {/* Left glow bar on AI messages */}
          {!isUser && (
            <div className="absolute -left-[1px] top-4 w-[2px] h-6 bg-secondary rounded-full shadow-[0_0_8px_rgba(86,220,245,0.8)]" />
          )}

          <div className="flex items-center gap-2 mb-1.5">
            <span className={`text-xs font-semibold ${isUser ? "text-primary/70" : "text-secondary/80"}`}>
              {isUser ? "You" : "LazyWizard"}
            </span>
            {message.isStreaming && (
              <span className="flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-secondary animate-[bounce_1s_infinite_0ms]" />
                <span className="w-1 h-1 rounded-full bg-secondary animate-[bounce_1s_infinite_200ms]" />
                <span className="w-1 h-1 rounded-full bg-secondary animate-[bounce_1s_infinite_400ms]" />
              </span>
            )}
          </div>

          <div className="prose prose-sm dark:prose-invert w-full min-w-0 max-w-none overflow-hidden">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || "");
                  const isInline = !className;
                  if (isInline) {
                    return (
                      <code className={`${className || ""} break-words whitespace-pre-wrap bg-surface-container-high/60 px-1.5 py-0.5 rounded-md text-[13px]`} {...props}>
                        {children}
                      </code>
                    );
                  }
                  return (
                    <CodeBlock
                      language={match ? match[1] : ""}
                      value={String(children).replace(/\n$/, "")}
                    />
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>

          {message.imageUrl && (
            <img
              src={message.imageUrl}
              alt="Generated"
              className="mt-2 rounded-xl max-w-full md:max-w-md w-full border border-white/[0.06]"
            />
          )}
        </div>

        {/* Copy button — appears on hover, only for non-empty non-streaming messages */}
        {!isUser && !message.isStreaming && message.content && (
          <button
            onClick={handleCopy}
            className="mt-1.5 flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-on-surface-variant/50 hover:text-on-surface-variant hover:bg-white/[0.04] transition-all opacity-0 group-hover:opacity-100"
          >
            <span className="material-symbols-outlined text-[14px]">{copied ? "check" : "content_copy"}</span>
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
    </motion.div>
  );
}
