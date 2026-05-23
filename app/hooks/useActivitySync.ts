"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useActivityStore } from "./useActivityStore";

/**
 * Call this once in any page that displays activity history.
 * - Syncs from server on mount so the current user sees only their data.
 * - Detects identity changes (login / logout / different user) and clears
 *   the in-memory store before re-syncing, preventing cross-user bleed.
 */
export function useActivitySync() {
  const { data: session, status } = useSession();
  const { clearActivities, syncActivities } = useActivityStore();
  const prevKey = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (status === "loading") return;

    const currentKey = session?.user?.id ?? "guest";

    if (prevKey.current !== undefined && prevKey.current !== currentKey) {
      clearActivities();
    }

    prevKey.current = currentKey;
    syncActivities();
  }, [session?.user?.id, status]); // eslint-disable-line react-hooks/exhaustive-deps
}
