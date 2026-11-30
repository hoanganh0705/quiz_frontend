"use client";

import { useCallback } from "react";

import { useQuery } from "@tanstack/react-query";

import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import { getRecentWinners } from "@/features/leaderboard/services/leaderboard.service";

export interface WinnerSummary {
  readonly userId: string;
  readonly username: string;
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
  readonly quizTitle: string;
  readonly amountWon: string;
  readonly timeAgo: string;
  readonly wonAt: string;
}

interface RecentWinnersResponse {
  readonly winners: readonly WinnerSummary[];
  readonly lastUpdated: string;
}

export interface UseLiveWinnersResult {
  readonly winners: readonly WinnerSummary[];
  readonly lastUpdated: string | null;
  readonly isLoading: boolean;
  readonly error: unknown;
  readonly refresh: () => Promise<void>;
  readonly isRetrying: boolean;
}

const EMPTY_WINNERS: readonly WinnerSummary[] = [];

export function useLiveWinners(enabled = true): UseLiveWinnersResult {
  const query = useQuery<RecentWinnersResponse | null>({
    queryKey: LEADERBOARD_KEYS.liveWinners(),
    queryFn: async () => {
      try {
        const payload = await getRecentWinners();
        return (payload as RecentWinnersResponse | null) ?? null;
      } catch {
        return null;
      }
    },
    enabled,
  });

  const refresh = useCallback(async (): Promise<void> => {
    if (!enabled) return;
    await query.refetch();
  }, [enabled, query]);

  return {
    winners: enabled ? (query.data?.winners ?? EMPTY_WINNERS) : EMPTY_WINNERS,
    lastUpdated: enabled ? (query.data?.lastUpdated ?? null) : null,
    isLoading: enabled ? query.isLoading : false,
    error: enabled ? query.error : null,
    refresh,
    isRetrying: enabled ? query.isFetching : false,
  };
}
