import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface Activity {
  id: string;
  type: "chat" | "image" | "transcript" | "upload" | "search" | "download" | "spotify";
  label: string;
  tag: string;
  timestamp: number;
}

interface ActivityStore {
  activities: Activity[];
  loading: boolean;
  error: string;
  addActivity: (activity: Omit<Activity, "id" | "timestamp">) => void;
  clearActivities: () => void;
  syncActivities: () => Promise<void>;
}

const MAX_ACTIVITIES = 50;

export const useActivityStore = create<ActivityStore>()(
  persist(
    (set, get) => ({
      activities: [],
      loading: false,
      error: "",
      addActivity: (activity) => {
        const newActivity: Activity = {
          ...activity,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
        };
        set((state) => {
          const merged = [newActivity, ...state.activities].slice(0, MAX_ACTIVITIES);
          return { activities: merged, error: "" };
        });

        // Sync to server
        if (typeof window !== "undefined") {
          const sessionId = localStorage.getItem("guest-session-id") || "";
          fetch("/api/activity", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-guest-session-id": sessionId,
            },
            body: JSON.stringify({
              type: activity.type,
              label: activity.label,
              tag: activity.tag,
            }),
          }).catch(() => {
            // Silently fail — localStorage is the source of truth offline
          });
        }
      },
      clearActivities: () => set({ activities: [] }),
      syncActivities: async () => {
        if (typeof window === "undefined") return;
        set({ loading: true, error: "" });
        try {
          const sessionId = localStorage.getItem("guest-session-id") || "";
          const res = await fetch("/api/activity", {
            headers: { "x-guest-session-id": sessionId },
          });
          const data = await res.json();
          if (data.activities && Array.isArray(data.activities)) {
            const serverActivities: Activity[] = data.activities.map((a: any) => ({
              id: a.id,
              type: a.type,
              label: a.label,
              tag: a.tag,
              timestamp: new Date(a.createdAt).getTime(),
            }));

            set((state) => {
              // Merge server + local, dedupe by id, sort by timestamp desc
              const map = new Map<string, Activity>();
              serverActivities.forEach((a) => map.set(a.id, a));
              state.activities.forEach((a) => {
                if (!map.has(a.id)) map.set(a.id, a);
              });
              const merged = Array.from(map.values())
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, MAX_ACTIVITIES);
              return { activities: merged, loading: false };
            });
          }
        } catch (e) {
          set({ error: "Failed to sync activities", loading: false });
        }
      },
    }),
    {
      name: "aivault-activity",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ activities: state.activities }),
    }
  )
);

export function formatTimeAgo(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export const activityIconMap: Record<Activity["type"], string> = {
  chat: "forum",
  image: "image",
  transcript: "graphic_eq",
  upload: "upload",
  search: "search",
  download: "download",
  spotify: "music_note",
};
