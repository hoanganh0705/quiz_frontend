"use client";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";

export interface UseDailyChallengeStreakViewResult {
  streak: number | null;
  isAuthenticated: boolean;
}

export function useDailyChallengeStreakView(
  dailyStreak?: number | null,
): UseDailyChallengeStreakViewResult {
  const { isAuthenticated } = useAuthSession();
  if (!isAuthenticated) {
    return { streak: null, isAuthenticated: false };
  }
  return {
    streak: dailyStreak ?? 0,
    isAuthenticated: true,
  };
}
