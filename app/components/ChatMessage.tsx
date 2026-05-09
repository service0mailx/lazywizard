"use client";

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

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className={`flex gap-3 md:gap-4 px-4 md:px-6 py-4 ${
        isUser ? "bg-transparent" : "bg-white/[0.02]"
      }`}
    >
      {/* Avatar */}
      <div
        className={`h-8 w-8 md:h-9 md:w-9 rounded-xl shrink-0 flex items-center justify-center ${
          isUser
            ? "bg-gradient-to-br from-primary/80 to-primary/40 text-white shadow-lg shadow-primary/20"
            : "bg-gradient-to-br from-secondary/20 to-secondary/5 text-secondary border border-secondary/20"
        }`}
      >
        <span className="material-symbols-outlined text-[18px]">
          {isUser ? "person" : "smart_toy"}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 space-y-2 min-w-0 pt-0.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-on-surface">
            {isUser ? "You" : "Assistant"}
          </span>
          {message.isStreaming && (
            <span className="flex items-center gap-1.5 text-xs text-secondary">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
              typing
            </span>
          )}
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-full overflow-x-auto">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || "");
                const isInline = !className;
                if (isInline) {
                  return (
                    <code className={className} {...props}>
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
            className="rounded-xl max-w-md w-full border border-white/10 shadow-lg"
          />
        )}
      </div>
    </motion.div>
  );
}
