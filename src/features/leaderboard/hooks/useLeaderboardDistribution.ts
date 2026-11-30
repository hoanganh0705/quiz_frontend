"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";

import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import {
  getLeaderboardDistribution,
  type LeaderboardPeriod,
} from "@/features/leaderboard/services/leaderboard.service";

export interface DistributionBucket {
  readonly label: string;
  readonly count: number;
}

export interface UseLeaderboardDistributionResult {
  readonly totalUsers: number;
  readonly remainingUsers: number;
  readonly buckets: readonly DistributionBucket[];
  readonly isLoading: boolean;
  readonly error: ApiError | null;
  readonly retry: () => Promise<void>;
}

interface NormalizedDistribution {
  readonly totalUsers: number;
  readonly remainingUsers: number;
  readonly buckets: readonly DistributionBucket[];
}

const EMPTY_BUCKETS: readonly DistributionBucket[] = [];

export function useLeaderboardDistribution(
  period: LeaderboardPeriod,
  enabled = true,
): UseLeaderboardDistributionResult {
  const query = useQuery<NormalizedDistribution>({
    queryKey: LEADERBOARD_KEYS.distribution(period),
    queryFn: async () => {
      const payload = await getLeaderboardDistribution({ period });
      if (!payload) {
        return { totalUsers: 0, remainingUsers: 0, buckets: [] };
      }
      const buckets = Array.isArray(payload.buckets)
        ? payload.buckets.map((bucket) => ({
            label: String(bucket.label),
            count: Number(bucket.count ?? 0),
          }))
        : [];
      return {
        totalUsers: Number(payload.totalUsers ?? 0),
        remainingUsers: Number(payload.remainingUsers ?? 0),
        buckets,
      };
    },
    enabled,
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );
  const retry = useCallback(async () => {
    if (!enabled) return;
    await query.refetch();
  }, [enabled, query]);

  return {
    totalUsers: enabled ? (query.data?.totalUsers ?? 0) : 0,
    remainingUsers: enabled ? (query.data?.remainingUsers ?? 0) : 0,
    buckets: enabled ? (query.data?.buckets ?? EMPTY_BUCKETS) : EMPTY_BUCKETS,
    isLoading: enabled ? query.isLoading : false,
    error: enabled ? error : null,
    retry,
  };
}
