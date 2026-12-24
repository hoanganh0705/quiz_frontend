"use client";

import { useUserControllerGetMyAnalytics } from "@/lib/api/generated/hooks/users/users";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { USERS_KEYS } from "@/features/users/query-keys";

export interface UseMyAnalyticsReturn {
  analytics: {
    xpTotal: number;
    quizzesCompleted: number;
    averageScore: number;
    totalTimeSpentMinutes: number;
    currentStreak: number;
    longestStreak: number;
  } | null;
  isLoading: boolean;
  error: Error | null;
}

type AnalyticsSummary = NonNullable<UseMyAnalyticsReturn["analytics"]>;

function selectAnalytics(raw: unknown): AnalyticsSummary {
  const envelope = raw as {
    data?: Record<string, unknown> & {
      summary?: {
        completedQuizzes?: number;
        averageScore?: number;
      };
    };
    summary?: {
      completedQuizzes?: number;
      averageScore?: number;
    };
  } & Partial<AnalyticsSummary>;

  const payload = envelope?.data ?? envelope;
  const summary = payload?.summary;

  return {
    xpTotal: typeof payload?.xpTotal === "number" ? payload.xpTotal : 0,
    quizzesCompleted:
      typeof payload?.quizzesCompleted === "number"
        ? payload.quizzesCompleted
        : typeof summary?.completedQuizzes === "number"
          ? summary.completedQuizzes
          : 0,
    averageScore:
      typeof payload?.averageScore === "number"
        ? payload.averageScore
        : typeof summary?.averageScore === "number"
          ? summary.averageScore
          : 0,
    totalTimeSpentMinutes:
      typeof payload?.totalTimeSpentMinutes === "number"
        ? payload.totalTimeSpentMinutes
        : 0,
    currentStreak:
      typeof payload?.currentStreak === "number" ? payload.currentStreak : 0,
    longestStreak:
      typeof payload?.longestStreak === "number" ? payload.longestStreak : 0,
  };
}

export function useMyAnalytics(): UseMyAnalyticsReturn {
  const { isAuthenticated } = useAuthSession();

  const { data, error, isLoading } = useUserControllerGetMyAnalytics<
    AnalyticsSummary,
    Error
  >({
    query: {
      queryKey: USERS_KEYS.myAnalytics(),
      enabled: isAuthenticated,
      refetchOnWindowFocus: true,
      select: selectAnalytics,
    },
  });

  if (!isAuthenticated) {
    return {
      analytics: null,
      isLoading: false,
      error: null,
    };
  }

  return {
    analytics: data ?? null,
    isLoading: isLoading && !error,
    error: error ?? null,
  };
}
