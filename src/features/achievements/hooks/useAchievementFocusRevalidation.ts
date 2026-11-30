"use client";

import { useEffect } from "react";

import { getQueryClient } from "@/providers/QueryProvider";

import { makeAchievementInvalidationKeys } from "@/features/achievements/query-keys";

export function useAchievementFocusRevalidation(): void {
  useEffect(() => {
    const handleFocus = () => {
      const keys = makeAchievementInvalidationKeys();

      try {
        const queryClient = getQueryClient();
        void queryClient.invalidateQueries({ queryKey: keys.catalog });
        void queryClient.invalidateQueries({ queryKey: keys.myBadges });
        void queryClient.invalidateQueries({ queryKey: keys.history });
      } catch {
        // Fail-open when QueryClient is unavailable
      }
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, []);
}
