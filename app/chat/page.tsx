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

function ChatContent() {
  const router = useRouter();
  const { messages, isLoading, addMessage, updateMessage, setLoading } =
    useChatStore();
  const { addActivity } = useActivityStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q");
  const [started, setStarted] = useState(false);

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
        headers: { "Content-Type": "application/json" },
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
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query }),
        });
        const data = await res.json();

        if (!res.ok && data.error?.includes("Internal exception")) {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: "🔍 Search is temporarily unavailable — the backend service is experiencing issues. Please try again later.",
          });
        } else {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content:
              data.results || data.error || "Search completed but no results found",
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
          body: formData,
        });
        const data = await res.json();

        if (res.status === 404) {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: "📤 The upload endpoint is not available on the backend. File upload is currently unsupported.",
          });
        } else if (!res.ok) {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: data.error || "Upload failed. The backend may only support PDF files for file search.",
          });
        } else {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content:
              data.url || data.message || "File uploaded successfully",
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
      <div className="flex-1 flex flex-col min-w-0 h-[calc(100vh-60px)]">
        <ScrollArea className="flex-1">
          <div className="max-w-3xl mx-auto px-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6">
                  <span className="material-symbols-outlined text-primary text-4xl">forum</span>
                </div>
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl md:text-3xl font-bold text-on-surface mb-3">
                  Welcome to AI Chat
                </h2>
                <p className="text-on-surface-variant max-w-md text-base">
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
    </Layout>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-secondary">
          <span className="animate-spin">⟳</span>
          Loading...
        </div>
      </div>
    }>
      <ChatContent />
    </Suspense>
  );
}
