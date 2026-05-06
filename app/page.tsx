"use client";

import { useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sidebar } from "./components/Sidebar";
import { ChatMessage } from "./components/ChatMessage";
import { MessageInput } from "./components/MessageInput";
import { TypingIndicator } from "./components/TypingIndicator";
import { useChatStore } from "./hooks/useChat";

export default function Home() {
  const { messages, isLoading, addMessage, updateMessage, setLoading } =
    useChatStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, isLoading]);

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
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar onNewChat={handleNewChat} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b px-4 py-3 flex items-center justify-between lg:justify-center">
          <h1 className="font-semibold text-sm lg:text-base truncate">
            Chat-API Web Interface
          </h1>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-3xl mx-auto">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
                <h2 className="text-2xl font-bold mb-2">Welcome to Chat-API</h2>
                <p className="text-muted-foreground max-w-md">
                  Reverse-engineered AI Chat interface. Select a model from the
                  sidebar and start chatting.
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
