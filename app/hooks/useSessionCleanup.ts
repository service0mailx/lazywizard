import { useEffect } from "react";
import { useSessionStore, isExpired } from "./useSessionStore";

const CHAT_KEY = "lazywizard-chat-session";
const IMAGE_KEY = "lazywizard-image-session";

function cleanupSessionStorage(ttl: number) {
  if (ttl <= 0) return;

  // Clean up chat messages
  try {
    const raw = sessionStorage.getItem(CHAT_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data?.state?.messages && Array.isArray(data.state.messages)) {
        const filtered = data.state.messages.filter(
          (m: any) => m.createdAt && !isExpired(m.createdAt, ttl)
        );
        if (filtered.length !== data.state.messages.length) {
          data.state.messages = filtered;
          sessionStorage.setItem(CHAT_KEY, JSON.stringify(data));
          // Dispatch storage event so Zustand rehydrates if needed
          window.dispatchEvent(new StorageEvent("storage", { key: CHAT_KEY }));
        }
      }
    }
  } catch {
    // ignore parse errors
  }

  // Clean up images
  try {
    const raw = sessionStorage.getItem(IMAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data?.createdAt && !data.downloaded && isExpired(data.createdAt, ttl)) {
        sessionStorage.removeItem(IMAGE_KEY);
        window.dispatchEvent(new StorageEvent("storage", { key: IMAGE_KEY }));
      }
    }
  } catch {
    // ignore parse errors
  }
}

export function useSessionCleanup() {
  const { sessionTTL } = useSessionStore();

  useEffect(() => {
    if (sessionTTL <= 0) return;

    // Run immediately on mount
    cleanupSessionStorage(sessionTTL);

    const id = setInterval(() => {
      cleanupSessionStorage(sessionTTL);
    }, 60_000);

    return () => clearInterval(id);
  }, [sessionTTL]);
}
