import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  imageUrl?: string;
  isStreaming?: boolean;
  createdAt?: number;
}

interface ChatStore {
  messages: Message[];
  selectedModel: string;
  isLoading: boolean;
  lastActivityAt: number;
  addMessage: (message: Message) => void;
  updateMessage: (id: string, content: string) => void;
  setLoading: (loading: boolean) => void;
  setModel: (model: string) => void;
  clearMessages: () => void;
}

const SESSION_KEY = "lazywizard-chat-session";

function getTTLFromLocalStorage(): number {
  try {
    const raw = localStorage.getItem("lazywizard-session-config");
    if (raw) {
      const data = JSON.parse(raw);
      return data?.state?.sessionTTL ?? 10;
    }
  } catch {
    // ignore
  }
  return 10;
}

function filterExpiredMessages(messages: Message[]): Message[] {
  const ttl = getTTLFromLocalStorage();
  if (ttl <= 0) return messages;
  const cutoff = Date.now() - ttl * 60 * 1000;
  return messages.filter((m) => (m.createdAt ?? 0) > cutoff);
}

export const useChatStore = create<ChatStore>()(
  persist(
    (set) => ({
      messages: [],
      selectedModel: "gpt-4o-2024-08-06",
      isLoading: false,
      lastActivityAt: Date.now(),
      addMessage: (message) =>
        set((state) => {
          const msgWithTimestamp = {
            ...message,
            createdAt: message.createdAt ?? Date.now(),
          };
          const newMessages = [...state.messages, msgWithTimestamp];
          return {
            messages: filterExpiredMessages(newMessages),
            lastActivityAt: Date.now(),
          };
        }),
      updateMessage: (id, content) =>
        set((state) => ({
          messages: state.messages.map((m) =>
            m.id === id ? { ...m, content } : m
          ),
        })),
      setLoading: (loading) => set({ isLoading: loading }),
      setModel: (model) => set({ selectedModel: model }),
      clearMessages: () => set({ messages: [], lastActivityAt: Date.now() }),
    }),
    {
      name: SESSION_KEY,
      storage: createJSONStorage(() => sessionStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.messages = filterExpiredMessages(state.messages);
        }
      },
    }
  )
);

export const models = [
  { id: "gpt-4o-mini-2024-07-18", name: "GPT-4o mini", provider: "OpenAI" },
  { id: "gpt-4o-2024-08-06", name: "GPT-4o", provider: "OpenAI" },
  { id: "gpt-4.1", name: "GPT-4.1", provider: "OpenAI" },
  { id: "gpt-4.1-nano", name: "GPT-4.1 Nano", provider: "OpenAI" },
  { id: "gpt_5", name: "GPT-5", provider: "OpenAI" },
  { id: "gpt_5_1", name: "GPT-5.1", provider: "OpenAI" },
  { id: "gpt_5_2", name: "GPT-5.2", provider: "OpenAI" },
  { id: "gpt_5_mini", name: "GPT-5 mini", provider: "OpenAI" },
  { id: "gpt_5_nano", name: "GPT-5 nano", provider: "OpenAI" },
  { id: "o3", name: "o3", provider: "OpenAI" },
  { id: "o3_mini", name: "o3-mini", provider: "OpenAI" },
  { id: "gemini_flash", name: "Gemini 2.0 Flash", provider: "Google" },
  { id: "gemini_2_5_flash", name: "Gemini 2.5 Flash", provider: "Google" },
  { id: "gemini_3_flash", name: "Gemini 3 Flash", provider: "Google" },
  { id: "gemini_3_pro", name: "Gemini 3 Pro", provider: "Google" },
  { id: "gemini_lite", name: "Gemini Lite", provider: "Google" },
  { id: "grok_4", name: "Grok-4", provider: "xAI" },
  { id: "grok_2", name: "Grok", provider: "xAI" },
  { id: "grok_3_mini", name: "Grok-3 mini", provider: "xAI" },
  { id: "grok_3_mini_beta", name: "Grok-3 mini Beta", provider: "xAI" },
  { id: "deepseek_reasoner", name: "DeepSeek-R1", provider: "DeepSeek" },
  { id: "deepseek_chat", name: "DeepSeek-V3", provider: "DeepSeek" },
  { id: "claude_haiku", name: "Claude Haiku 4.5", provider: "Anthropic" },
];
