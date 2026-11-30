"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import {
  getMyRank,
  type LeaderboardPeriod,
} from "@/features/leaderboard/services/leaderboard.service";

import type {
  PeakRanksResponseDto,
  UserBadgesDto,
  UserRankPositionDto,
  UserRankResponseDto,
} from "@/lib/api/generated/schemas";

export interface UseMyRankingResult {
  data: UserRankResponseDto | null;
  isLoading: boolean;
  error: ApiError | null;
  isAuthenticated: boolean;
  isStale?: boolean;
  lastValidatedAt?: string | null;
  retry: () => Promise<void>;
}

export function getWeeklyPosition(
  data: UserRankResponseDto | null,
): UserRankPositionDto | null {
  return data?.global?.weekly ?? null;
}

export function getMonthlyPosition(
  data: UserRankResponseDto | null,
): UserRankPositionDto | null {
  return data?.global?.monthly ?? null;
}

export function getAllTimePosition(
  data: UserRankResponseDto | null,
): UserRankPositionDto | null {
  return data?.global?.allTime ?? null;
}

export function getPositionForPeriod(
  data: UserRankResponseDto | null,
  period: LeaderboardPeriod,
): UserRankPositionDto | null {
  if (period === "monthly") return getMonthlyPosition(data);
  if (period === "all_time") return getAllTimePosition(data);
  return getWeeklyPosition(data);
}

export function getPeakRanks(
  data: UserRankResponseDto | null,
): PeakRanksResponseDto | null {
  return data?.peakRanks ?? null;
}

export function getBadges(
  data: UserRankResponseDto | null,
): UserBadgesDto | null {
  return data?.badges ?? null;
}

export function useMyRanking(refreshInterval?: number): UseMyRankingResult {
  const { isAuthenticated } = useAuthState();

  const query = useQuery<UserRankResponseDto | null>({
    queryKey: LEADERBOARD_KEYS.myRank(),
    queryFn: async () => (await getMyRank()) ?? null,
    enabled: isAuthenticated,
    refetchOnWindowFocus: true,
    refetchInterval: isAuthenticated ? refreshInterval : false,
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );

  const retry = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) return;
    await query.refetch();
  }, [isAuthenticated, query]);

  if (!isAuthenticated) {
    return {
      data: null,
      isLoading: false,
      error: null,
      isAuthenticated: false,
      isStale: false,
      lastValidatedAt: null,
      retry,
    };
  }

  return {
    data: query.data ?? null,
    isLoading: query.isLoading,
    error,
    isAuthenticated,
    isStale: query.data !== undefined && query.isFetching,
    lastValidatedAt:
      query.dataUpdatedAt > 0
        ? new Date(query.dataUpdatedAt).toISOString()
        : null,
    retry,
  };
}
