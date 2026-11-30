"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";

import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import {
  getUserRank,
  getUserRankingHistory,
  type LeaderboardPeriod,
} from "@/features/leaderboard/services/leaderboard.service";

import type { RankingHistoryPoint } from "./useMyRankInsights";
import type {
  PublicRankingHistoryResponseDto,
  UserRankResponseDto,
} from "@/lib/api/generated/schemas";

export interface SelectedPlayerPreview {
  readonly userId: string;
  readonly displayName: string;
  readonly username?: string | null;
  readonly avatarUrl?: string | null;
  readonly rank?: number | null;
  readonly xp?: number | null;
  readonly isCurrentUser?: boolean;
}

export interface PlayerDossierData {
  readonly profileRank: UserRankResponseDto | null;
  readonly history: readonly RankingHistoryPoint[];
  readonly resolvedUsername: string | null;
}

export interface UsePlayerDossierResult {
  readonly profileRank: UserRankResponseDto | null;
  readonly history: readonly RankingHistoryPoint[];
  readonly resolvedUsername: string | null;
  readonly isLoading: boolean;
  readonly error: ApiError | null;
  readonly retry: () => Promise<void>;
}

const EMPTY_HISTORY: readonly RankingHistoryPoint[] = [];

export function usePlayerDossier(
  player: SelectedPlayerPreview | null,
  period: LeaderboardPeriod,
): UsePlayerDossierResult {
  const userId = player?.userId ?? null;

  const query = useQuery<PlayerDossierData>({
    queryKey: userId
      ? LEADERBOARD_KEYS.dossier(userId, period)
      : [...LEADERBOARD_KEYS.all, "dossier", "disabled"],
    queryFn: async () => {
      if (!userId) {
        return { profileRank: null, history: [], resolvedUsername: null };
      }

      const [rankOutcome, historyOutcome] = await Promise.allSettled([
        getUserRank(userId),
        getUserRankingHistory(userId, { period }),
      ]);

      const profileRank: UserRankResponseDto | null =
        rankOutcome.status === "fulfilled" ? (rankOutcome.value ?? null) : null;

      let history: readonly RankingHistoryPoint[] = [];
      let resolvedUsername: string | null = null;
      if (historyOutcome.status === "fulfilled" && historyOutcome.value) {
        const payload = historyOutcome.value as PublicRankingHistoryResponseDto;
        if (typeof payload.username === "string") {
          resolvedUsername = payload.username;
        }
        if (Array.isArray(payload.history)) {
          history = payload.history
            .map((item) => ({
              date: String(item.date),
              rank: Number(item.rank),
            }))
            .filter((item) => !Number.isNaN(item.rank) && item.rank > 0);
        }
      }

      return { profileRank, history, resolvedUsername };
    },
    enabled: Boolean(userId),
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );
  const retry = useCallback(async () => {
    if (!userId) return;
    await query.refetch();
  }, [query, userId]);

  if (!userId) {
    return {
      profileRank: null,
      history: EMPTY_HISTORY,
      resolvedUsername: null,
      isLoading: false,
      error: null,
      retry,
    };
  }

  return {
    profileRank: query.data?.profileRank ?? null,
    history: query.data?.history ?? EMPTY_HISTORY,
    resolvedUsername: query.data?.resolvedUsername ?? null,
    isLoading: query.isLoading,
    error,
    retry,
  };
}
