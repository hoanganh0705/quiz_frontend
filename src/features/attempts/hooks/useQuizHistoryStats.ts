"use client";

import { useQuery } from "@tanstack/react-query";

import { getQueryClient } from "@/providers/QueryProvider";

import { ApiError, coerceToApiError } from "@/lib/api";

import { useAuthSessionId } from "@/features/auth/hooks/use-auth-session-id";

import { ATTEMPT_KEYS } from "@/features/attempts/query-keys";
import { getMyQuizHistoryStats } from "@/features/attempts/services/attempts.service";

import type { UserAttemptStatsResponseDto } from "@/lib/api/generated/schemas";

export interface UseQuizHistoryStatsResult {
  stats: UserAttemptStatsResponseDto | null;
  isLoading: boolean;
  error: ApiError | null;
}

export function useQuizHistoryStats(): UseQuizHistoryStatsResult {
  const sessionId = useAuthSessionId();

  const { data, isLoading, error } = useQuery(
    {
      queryKey: ATTEMPT_KEYS.historyStats(sessionId ?? "anon"),
      queryFn: () => getMyQuizHistoryStats(),
      enabled: Boolean(sessionId),
      staleTime: 60_000,
    },
    getQueryClient(),
  );

  return {
    stats: data ?? null,
    isLoading,
    error: error ? coerceToApiError(error) : null,
  };
}
