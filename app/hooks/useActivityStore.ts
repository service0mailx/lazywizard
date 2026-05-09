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
  addActivity: (activity: Omit<Activity, "id" | "timestamp">) => void;
  clearActivities: () => void;
}

const MAX_ACTIVITIES = 10;

export const useActivityStore = create<ActivityStore>()(
  persist(
    (set) => ({
      activities: [],
      addActivity: (activity) =>
        set((state) => {
          const newActivity: Activity = {
            ...activity,
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            timestamp: Date.now(),
          };
          const merged = [newActivity, ...state.activities].slice(0, MAX_ACTIVITIES);
          return { activities: merged };
        }),
      clearActivities: () => set({ activities: [] }),
    }),
    {
      name: "aivault-activity",
      storage: createJSONStorage(() => localStorage),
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
