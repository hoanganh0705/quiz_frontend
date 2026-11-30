"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import {
  getMyPercentile,
  getMyRankingHistory,
  getMyRankingMilestones,
  getMyRankMovement,
  type LeaderboardPeriod,
} from "@/features/leaderboard/services/leaderboard.service";

import type {
  RankingHistoryItemDto,
  RankingMilestoneDto,
} from "@/lib/api/generated/schemas";

export interface NormalizedPercentile {
  readonly rank: number | null;
  readonly totalUsers: number;
  readonly percentile: number | null;
  readonly percentileLabel: string | null;
  readonly betterThanUsers: number | null;
  readonly worseThanUsers: number | null;
}

export interface NormalizedMovement {
  readonly previousRank: number | null;
  readonly currentRank: number | null;
  readonly change: number | null;
  readonly direction: "up" | "down" | "same" | "new";
}

export interface RankingHistoryPoint {
  readonly date: string;
  readonly rank: number;
}

export interface RankingMilestoneItem {
  readonly milestone: string;
  readonly rank: number;
  readonly achievedAt: string;
}

const EMPTY_HISTORY: readonly RankingHistoryPoint[] = [];
const EMPTY_MILESTONES: readonly RankingMilestoneItem[] = [];

export function useMyPercentile(period: LeaderboardPeriod, enabled = true) {
  const { isAuthenticated } = useAuthState();
  const active = enabled && isAuthenticated;

  const query = useQuery<NormalizedPercentile | null>({
    queryKey: LEADERBOARD_KEYS.myPercentile(period),
    queryFn: async () => {
      const d = await getMyPercentile({ period });
      if (!d) return null;
      return {
        rank: d.rank !== null && d.rank !== undefined ? Number(d.rank) : null,
        totalUsers: Number(d.totalUsers ?? 0),
        percentile:
          d.percentile !== null && d.percentile !== undefined
            ? Number(d.percentile)
            : null,
        percentileLabel:
          typeof d.percentileLabel === "string" ? d.percentileLabel : null,
        betterThanUsers:
          d.betterThanUsers !== null && d.betterThanUsers !== undefined
            ? Number(d.betterThanUsers)
            : null,
        worseThanUsers:
          d.worseThanUsers !== null && d.worseThanUsers !== undefined
            ? Number(d.worseThanUsers)
            : null,
      };
    },
    enabled: active,
    refetchOnWindowFocus: true,
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );
  const retry = useCallback(async () => {
    if (!active) return;
    await query.refetch();
  }, [active, query]);

  return {
    data: active ? (query.data ?? null) : null,
    isLoading: active ? query.isLoading : false,
    error: active ? error : null,
    retry,
  };
}

export function useMyRankMovement(period: LeaderboardPeriod, enabled = true) {
  const { isAuthenticated } = useAuthState();
  const active = enabled && isAuthenticated;

  const query = useQuery<NormalizedMovement | null>({
    queryKey: LEADERBOARD_KEYS.myMovement(period),
    queryFn: async () => {
      const d = await getMyRankMovement({ period });
      if (!d) return null;
      const dirRaw = String(d.direction ?? "same").toLowerCase();
      const direction: NormalizedMovement["direction"] =
        dirRaw === "up"
          ? "up"
          : dirRaw === "down"
            ? "down"
            : dirRaw === "new"
              ? "new"
              : "same";
      return {
        previousRank:
          d.previousRank !== null && d.previousRank !== undefined
            ? Number(d.previousRank)
            : null,
        currentRank:
          d.currentRank !== null && d.currentRank !== undefined
            ? Number(d.currentRank)
            : null,
        change:
          d.change !== null && d.change !== undefined ? Number(d.change) : null,
        direction,
      };
    },
    enabled: active,
    refetchOnWindowFocus: true,
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );
  const retry = useCallback(async () => {
    if (!active) return;
    await query.refetch();
  }, [active, query]);

  return {
    data: active ? (query.data ?? null) : null,
    isLoading: active ? query.isLoading : false,
    error: active ? error : null,
    retry,
  };
}

export function useMyRankingHistory(period: LeaderboardPeriod, enabled = true) {
  const { isAuthenticated } = useAuthState();
  const active = enabled && isAuthenticated;

  const query = useQuery<readonly RankingHistoryPoint[]>({
    queryKey: LEADERBOARD_KEYS.myHistory(period),
    queryFn: async () => {
      const payload = await getMyRankingHistory({ period });
      const raw = payload as
        | RankingHistoryItemDto[]
        | { items?: RankingHistoryItemDto[] }
        | undefined;
      const rawList = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.items)
          ? raw.items
          : [];
      return rawList
        .map((item) => ({
          date: String(item.date),
          rank: Number(item.rank),
        }))
        .filter((item) => !Number.isNaN(item.rank) && item.rank > 0);
    },
    enabled: active,
    refetchOnWindowFocus: true,
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );
  const retry = useCallback(async () => {
    if (!active) return;
    await query.refetch();
  }, [active, query]);

  return {
    history: active ? (query.data ?? EMPTY_HISTORY) : EMPTY_HISTORY,
    isLoading: active ? query.isLoading : false,
    isStale: active ? query.data !== undefined && query.isFetching : false,
    error: active ? error : null,
    retry,
  };
}

export function useMyRankingMilestones(enabled = true) {
  const { isAuthenticated } = useAuthState();
  const active = enabled && isAuthenticated;

  const query = useQuery<readonly RankingMilestoneItem[]>({
    queryKey: LEADERBOARD_KEYS.myMilestones(),
    queryFn: async () => {
      const payload = await getMyRankingMilestones();
      const raw = payload as
        | RankingMilestoneDto[]
        | { items?: RankingMilestoneDto[] }
        | undefined;
      const rawList = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.items)
          ? raw.items
          : [];
      return rawList.map((item) => ({
        milestone: String(item.milestone),
        rank: Number(item.rank),
        achievedAt: String(item.achievedAt ?? ""),
      }));
    },
    enabled: active,
    refetchOnWindowFocus: true,
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );
  const retry = useCallback(async () => {
    if (!active) return;
    await query.refetch();
  }, [active, query]);

  return {
    milestones: active ? (query.data ?? EMPTY_MILESTONES) : EMPTY_MILESTONES,
    isLoading: active ? query.isLoading : false,
    isStale: active ? query.data !== undefined && query.isFetching : false,
    error: active ? error : null,
    retry,
  };
}
