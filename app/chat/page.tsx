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

  return (
    <Layout onNewChat={handleNewChat} title="AI Chat">
      <div className="flex-1 flex flex-col min-w-0 h-[calc(100dvh-60px)] lg:h-[calc(100dvh-72px)]">
        <ScrollArea className="flex-1">
          <div className="max-w-3xl mx-auto px-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6 relative">
                  <div className="absolute inset-0 bg-primary rounded-2xl blur-xl opacity-10"></div>
                  <span className="material-symbols-outlined text-primary text-4xl relative">forum</span>
                </div>
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl md:text-3xl font-bold text-on-surface mb-3">
                  Welcome to AI Chat
                </h2>
                <p className="text-on-surface-variant max-w-md text-base leading-relaxed">
                  Start a conversation with advanced AI models. Use the toolbar below for images, search, transcripts, and file uploads.
                </p>
              </div>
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
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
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
