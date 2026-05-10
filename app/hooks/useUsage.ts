"use client";

import { useState, useCallback } from "react";

interface UsageState {
  remaining: number;
  limit: number;
  tier: string;
}

export function useUsage() {
  const [usage, setUsage] = useState<UsageState | null>(null);
  const [showBadge, setShowBadge] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const checkUsage = useCallback(async (tool: string) => {
    try {
      const sessionId = localStorage.getItem("guest-session-id") || "";
      const res = await fetch("/api/usage/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({ tool }),
      });

      const data = await res.json();
      setUsage(data);

      if (!data.allowed) {
        setShowModal(true);
        return false;
      }

      setShowBadge(true);
      setTimeout(() => setShowBadge(false), 3000);
      return true;
    } catch (e) {
      return true;
    }
  }, []);

  const trackUsage = useCallback(async (tool: string) => {
    try {
      const sessionId = localStorage.getItem("guest-session-id") || "";
      const res = await fetch("/api/usage/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({ tool }),
      });

      const data = await res.json();
      setUsage(data);
    } catch (e) {
      // Silently fail
    }
  }, []);

  return {
    usage,
    showBadge,
    showModal,
    setShowModal,
    checkUsage,
    trackUsage,
  };
}
