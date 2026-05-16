"use client";

import { useRef, useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Layout } from "../components/Layout";
import { ChatMessage } from "../components/ChatMessage";
import { MessageInput } from "../components/MessageInput";
import { TypingIndicator } from "../components/TypingIndicator";
import { useChatStore } from "../hooks/useChat";
import { useActivityStore } from "../hooks/useActivityStore";
import { useSearchParams } from "next/navigation";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";
import { motion } from "framer-motion";

function ChatContent() {
  const router = useRouter();
  const { messages, isLoading, addMessage, updateMessage, setLoading } =
    useChatStore();
  const { addActivity } = useActivityStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q");
  const [started, setStarted] = useState(false);
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (initialQuery && !started) {
      setStarted(true);
      handleSend(initialQuery);
    }
  }, [initialQuery]);

  const handleSend = async (content: string) => {
    const allowed = await checkUsage("chat");
    if (!allowed) return;

    const userMsg = {
      id: Date.now().toString(),
      role: "user" as const,
      content,
    };
    addMessage(userMsg);
    addActivity({ type: "chat", label: content.slice(0, 60), tag: "AI Chat" });
    setLoading(true);

    const assistantId = (Date.now() + 1).toString();
    addMessage({
      id: assistantId,
      role: "assistant",
      content: "",
      isStreaming: true,
    });

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({
          messages: [
            ...messages.map((m) => ({ role: m.role, content: m.content })),
            { role: "user", content },
          ],
        }),
      });

      if (!res.ok) throw new Error("Failed to fetch");

      const data = await res.json();
      updateMessage(
        assistantId,
        data.content || data.error || "No response"
      );
    } catch (e) {
      updateMessage(assistantId, "Error: Could not connect to API");
    }

    setLoading(false);
  };

  const handleAction = async (action: string, payload?: any) => {
    if (action === "navigate" && typeof payload === "string") {
      router.push(payload);
      return;
    }

    if (action === "search" && typeof payload === "string") {
      const query = payload;
      const allowed = await checkUsage("search");
      if (!allowed) return;

      addActivity({ type: "search", label: `Search: ${query.slice(0, 60)}`, tag: "Search" });
      const userMsg = {
        id: Date.now().toString(),
        role: "user" as const,
        content: `Search: ${query}`,
      };
      addMessage(userMsg);
      setLoading(true);

      try {
        const res = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
          body: JSON.stringify({ query }),
        });
        const data = await res.json();

        if (!res.ok) {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: data.error || "Search failed. Please try again.",
          });
        } else {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content:
              data.results || "Search completed but no results found.",
          });
        }
      } catch (e) {
        addMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "Error performing search",
        });
      }
      setLoading(false);
      return;
    }

    if (action === "upload" && payload instanceof File) {
      const file = payload;
      const allowed = await checkUsage("upload");
      if (!allowed) return;

      addActivity({ type: "upload", label: `Upload: ${file.name}`, tag: "File" });

      const userMsg = {
        id: Date.now().toString(),
        role: "user" as const,
        content: `Upload file: ${file.name}`,
      };
      addMessage(userMsg);
      setLoading(true);

      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "x-guest-session-id": sessionId },
          body: formData,
        });
        const data = await res.json();

        if (!res.ok) {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: data.error || "Upload failed. Only PDF files are supported.",
          });
        } else {
          const fileUri = data.data?.fileUri || data.url || data.message;
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: fileUri
              ? `📄 PDF uploaded successfully.\n\nFile URI: ${fileUri}`
              : "File uploaded successfully.",
          });
        }
      } catch (e) {
        addMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "Error uploading file",
        });
      }
      setLoading(false);
      return;
    }
  };

  const handleNewChat = () => {
    useChatStore.getState().clearMessages();
  };

  const suggestions = [
    { icon: "code", label: "Code", text: "Write a Python function that...", color: "text-violet-400" },
    { icon: "edit_note", label: "Writing", text: "Write a professional email about...", color: "text-blue-400" },
    { icon: "search", label: "Research", text: "Explain the key concepts of...", color: "text-secondary" },
    { icon: "psychology", label: "Analysis", text: "Analyze the pros and cons of...", color: "text-primary" },
    { icon: "auto_fix_high", label: "Creative", text: "Write a short story about...", color: "text-pink-400" },
    { icon: "calculate", label: "Math", text: "Help me solve this problem...", color: "text-green-400" },
  ];

  return (
    <Layout onNewChat={handleNewChat} title="AI Chat">
      <div className="flex-1 flex flex-col min-w-0 h-[calc(100dvh-60px)] lg:h-[calc(100dvh-72px)] relative">

        {/* Status bar */}
        <div className="shrink-0 h-10 border-b border-white/[0.05] flex items-center px-4 md:px-6 gap-3 bg-surface/40 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary shadow-[0_0_6px_rgba(86,220,245,0.9)] animate-pulse" />
            <span className="text-[11px] font-semibold text-secondary/80 uppercase tracking-wider">AIVault Core Online</span>
          </div>
          <div className="h-3 w-px bg-white/10" />
          <span className="text-[11px] text-on-surface-variant/50">AIVault Core</span>
          <div className="ml-auto">
            <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
          </div>
        </div>

        <ScrollArea className="flex-1 relative z-10">
          <div className="max-w-3xl mx-auto px-2 md:px-4 pb-4">
            {messages.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center min-h-[calc(100dvh-240px)] text-center px-4"
              >
                {/* Hero icon */}
                <div className="relative mb-6">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-secondary/20 to-primary/20 border border-secondary/20 flex items-center justify-center relative z-10">
                    <span className="material-symbols-outlined text-secondary text-5xl" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                  </div>
                  <div className="absolute inset-0 bg-secondary/10 rounded-2xl blur-2xl" />
                </div>

                <h2 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
                  How can I help?
                </h2>
                <p className="text-on-surface-variant max-w-sm text-sm leading-relaxed mb-8">
                  Ask anything — code, writing, research, math. Use the toolbar below for image generation, web search, and file uploads.
                </p>

                {/* Suggestion grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full max-w-lg">
                  {suggestions.map((s) => (
                    <button
                      key={s.text}
                      onClick={() => handleSend(s.text)}
                      className="group flex flex-col gap-1.5 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.07] hover:border-white/[0.14] transition-all text-left"
                    >
                      <span className={`material-symbols-outlined text-[20px] ${s.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                      <span className="text-[11px] font-semibold text-on-surface-variant/60 uppercase tracking-wider">{s.label}</span>
                      <span className="text-xs text-on-surface-variant leading-snug">{s.text}</span>
                    </button>
                  ))}
                </div>

                {/* Prompt builder nudge */}
                <div className="mt-6 flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary/5 border border-primary/15 text-xs text-primary/70 hover:bg-primary/10 transition-colors cursor-pointer" onClick={() => router.push("/prompt-builder")}>
                  <span className="material-symbols-outlined text-[16px]">auto_fix_high</span>
                  Need a better prompt? Try the <strong className="text-primary ml-1">Prompt Builder →</strong>
                </div>
              </motion.div>
            )}

            {messages.map((message, index) => (
              <ChatMessage key={message.id} message={message} index={index} />
            ))}

            {isLoading &&
              messages[messages.length - 1]?.role !== "assistant" && (
                <TypingIndicator />
              )}

            <div ref={scrollRef} />
          </div>
        </ScrollArea>

        <MessageInput onSend={handleSend} onAction={handleAction} isLoading={isLoading} />
      </div>
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-secondary">
          <span className="material-symbols-outlined animate-spin">progress_activity</span>
          Loading...
        </div>
      </div>
    }>
      <ChatContent />
    </Suspense>
  );
}
