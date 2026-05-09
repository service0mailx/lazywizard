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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className={`flex gap-4 px-4 md:px-6 py-5 w-full max-w-full ${
        isUser ? "bg-transparent" : "bg-surface-container/30"
      }`}
    >
      <div
        className={`h-9 w-9 rounded-xl shrink-0 flex items-center justify-center ${
          isUser
            ? "bg-primary text-on-primary"
            : "bg-secondary/20 text-secondary border border-secondary/20"
        }`}
      >
        <span className="material-symbols-outlined text-[20px]">
          {isUser ? "person" : "smart_toy"}
        </span>
      </div>

      <div className="flex-1 space-y-2 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-on-surface">
            {isUser ? "You" : "Assistant"}
          </span>
          {message.isStreaming && (
            <span className="text-xs text-secondary animate-pulse flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
              typing
            </span>
          )}
        </div>

        <div className="prose prose-sm dark:prose-invert w-full min-w-0 max-w-full overflow-x-auto">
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
            className="rounded-lg max-w-full md:max-w-md w-full border border-white/10"
          />
        )}
      </div>
    </motion.div>
  );
}
