"use client";

import { useEffect } from "react";

export function useGuestSession() {
  useEffect(() => {
    if (!localStorage.getItem("guest-session-id")) {
      const id = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem("guest-session-id", id);
    }
  }, []);
}
