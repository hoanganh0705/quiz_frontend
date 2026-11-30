"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";

import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import { getTopMovers } from "@/features/leaderboard/services/leaderboard.service";

import type { TopMoverDto } from "@/lib/api/generated/schemas";
import type { RankingControllerGetTopMoversPeriod } from "@/lib/api/generated/schemas/rankingControllerGetTopMoversPeriod";

export type TopMoversPeriod = RankingControllerGetTopMoversPeriod;

const DEFAULT_PERIOD: TopMoversPeriod = "weekly";
const EMPTY_MOVERS: readonly TopMoverDto[] = [];

export interface UseTopMoversResult {
  readonly movers: readonly TopMoverDto[];
  readonly isLoading: boolean;
  readonly error: ApiError | null;
  readonly retry: () => Promise<void>;
}

export function useTopMovers(
  period: TopMoversPeriod = DEFAULT_PERIOD,
): UseTopMoversResult {
  const query = useQuery<readonly TopMoverDto[]>({
    queryKey: LEADERBOARD_KEYS.topMovers(period),
    queryFn: async () => {
      const data = await getTopMovers({ period });
      if (!Array.isArray(data)) {
        throw ApiError.fromInput({
          status: 502,
          code: "GLOBAL_INVALID_RESPONSE",
          message: "Invalid payload from /leaderboard/top-movers",
        });
      }
      return data;
    },
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );
  const retry = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    movers: query.data ?? EMPTY_MOVERS,
    isLoading: query.isLoading,
    error,
    retry,
  };
}
