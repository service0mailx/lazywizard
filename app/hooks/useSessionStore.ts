import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface SessionStore {
  sessionTTL: number; // minutes, 0 = disabled
  siteName: string;
  logoStyle: string;
  setSessionTTL: (ttl: number) => void;
  setSiteName: (name: string) => void;
  setLogoStyle: (style: string) => void;
}

export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      sessionTTL: 10,
      siteName: "LazyWizard",
      logoStyle: "default",
      setSessionTTL: (ttl) => set({ sessionTTL: Math.max(0, Math.min(30, ttl)) }),
      setSiteName: (name) => set({ siteName: name.trim().slice(0, 30) || "LazyWizard" }),
      setLogoStyle: (style) => set({ logoStyle: style.trim() || "default" }),
    }),
    {
      name: "lazywizard-session-config",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export function isExpired(createdAt: number, ttlMinutes: number): boolean {
  if (ttlMinutes <= 0) return false;
  return Date.now() - createdAt > ttlMinutes * 60 * 1000;
}
