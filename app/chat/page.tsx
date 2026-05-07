"use client";

import { useRef, useEffect, useState, Suspense } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sidebar } from "../components/Sidebar";
import { ChatMessage } from "../components/ChatMessage";
import { MessageInput } from "../components/MessageInput";
import { TypingIndicator } from "../components/TypingIndicator";
import { useChatStore } from "../hooks/useChat";
import { useSearchParams } from "next/navigation";

function ChatContent() {
  const { messages, isLoading, addMessage, updateMessage, setLoading } =
    useChatStore();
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

  const handleSend = async (content: string, type?: string) => {
    if (type === "image") {
      const prompt = window.prompt("Enter image prompt:");
      if (!prompt) return;
      const userMsg = {
        id: Date.now().toString(),
        role: "user" as const,
        content: `Generate image: ${prompt}`,
      };
      addMessage(userMsg);
      setLoading(true);

      try {
        const res = await fetch("/api/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, width: 1024, height: 1024 }),
        });
        const data = await res.json();
        addMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: data.imageUrl
            ? "Here's your generated image:"
            : data.error || "Failed to generate image",
          imageUrl: data.imageUrl,
        });
      } catch (e) {
        addMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "Error generating image",
        });
      }
      setLoading(false);
      return;
    }

    if (type === "search") {
      const query = window.prompt("Enter search query:");
      if (!query) return;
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
        addMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content:
            data.results || data.error || "Search completed but no results found",
        });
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

    if (type === "youtube") {
      const url = window.prompt("Enter YouTube URL:");
      if (!url) return;
      const userMsg = {
        id: Date.now().toString(),
        role: "user" as const,
        content: `Get transcript: ${url}`,
      };
      addMessage(userMsg);
      setLoading(true);

      try {
        const res = await fetch("/api/transcript", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        const data = await res.json();
        addMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: data.transcript || data.error || "No transcript found",
        });
      } catch (e) {
        addMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "Error fetching transcript",
        });
      }
      setLoading(false);
      return;
    }

    if (type === "upload") {
      const input = document.createElement("input");
      input.type = "file";
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const formData = new FormData();
        formData.append("file", file);

        const userMsg = {
          id: Date.now().toString(),
          role: "user" as const,
          content: `Upload file: ${file.name}`,
        };
        addMessage(userMsg);
        setLoading(true);

        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });
          const data = await res.json();
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content:
              data.url || data.message || data.error || "File uploaded successfully",
          });
        } catch (e) {
          addMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: "Error uploading file",
          });
        }
        setLoading(false);
      };
      input.click();
      return;
    }

    const userMsg = {
      id: Date.now().toString(),
      role: "user" as const,
      content,
    };
    addMessage(userMsg);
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

  const handleNewChat = () => {
    useChatStore.getState().clearMessages();
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar onNewChat={handleNewChat} />

      <div className="flex-1 flex flex-col min-w-0 md:ml-64">
        <header className="border-b border-white/10 px-6 py-4 flex items-center justify-center glass-panel sticky top-0 z-30">
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface truncate">
            AI Chat
          </h1>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-3xl mx-auto">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6">
                  <span className="material-symbols-outlined text-primary text-4xl">forum</span>
                </div>
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-on-surface mb-3">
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

        <MessageInput onSend={handleSend} isLoading={isLoading} />
      </div>
    </div>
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
