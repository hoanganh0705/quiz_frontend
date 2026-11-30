"use client";

import { useCallback, useMemo } from "react";

import { useInfiniteQuery } from "@tanstack/react-query";

import { ApiError, appendUniqueById, coerceToApiError, projectWithId } from "@/lib/api";

import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import {
  getLeaderboardWithPagination,
  type LeaderboardPeriod,
} from "@/features/leaderboard/services/leaderboard.service";

import type { LeaderboardEntryDto } from "@/lib/api/generated/schemas";

export const LEADERBOARD_PAGE_LIMIT = 20;

export type LeaderboardEntryWithId = LeaderboardEntryDto & { id: string };

interface LeaderboardPageData {
  readonly items: readonly LeaderboardEntryWithId[];
  readonly page: number;
  readonly hasMore: boolean;
  readonly totalParticipants: number | null;
  readonly resetInSeconds: number | null;
}

export interface UseLeaderboardResult {
  entries: readonly LeaderboardEntryWithId[];
  totalParticipants?: number | null;
  resetInSeconds?: number | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  error: ApiError | null;
  refresh: () => Promise<void>;
  retryBannerVisible: boolean;
  isStale?: boolean;
}

export interface UseLeaderboardOptions {
  enabled?: boolean;
}

export function useLeaderboard(
  period: LeaderboardPeriod,
  options?: UseLeaderboardOptions,
): UseLeaderboardResult {
  const enabled = options?.enabled ?? true;

  const query = useInfiniteQuery<LeaderboardPageData, unknown>({
    queryKey: LEADERBOARD_KEYS.list(period, LEADERBOARD_PAGE_LIMIT),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const page = typeof pageParam === "number" ? pageParam : 1;
      const offset = (page - 1) * LEADERBOARD_PAGE_LIMIT;
      const payload = await getLeaderboardWithPagination(period, {
        limit: LEADERBOARD_PAGE_LIMIT,
        offset,
      });

      const rawEntries = payload?.entries ?? [];
      const normalized = rawEntries.map((entry) => ({
        ...entry,
        rank: Number(entry.rank),
        denseRank: Number(entry.denseRank),
        xp: Number(entry.xp),
      }));
      const items = projectWithId(normalized, "userId");

      const totalParticipants =
        typeof payload?.totalParticipants === "number"
          ? payload.totalParticipants
          : null;
      const resetInSeconds =
        typeof payload?.period?.resetInSeconds === "number"
          ? payload.period.resetInSeconds
          : null;

      return {
        items,
        page,
        hasMore: payload?.pagination?.hasMore ?? false,
        totalParticipants,
        resetInSeconds,
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled,
    retry: false,
    refetchOnWindowFocus: true,
  });

  const entries = useMemo<readonly LeaderboardEntryWithId[]>(() => {
    const pages = query.data?.pages;
    if (!pages || pages.length === 0) return [];
    const combined: LeaderboardEntryWithId[] = [];
    for (const page of pages) {
      for (const item of page.items) {
        combined.push(item);
      }
    }
    return appendUniqueById([], combined);
  }, [query.data?.pages]);

  const firstPage = query.data?.pages[0];
  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );

  const loadMore = useCallback(() => {
    if (!query.hasNextPage || query.isFetchingNextPage) return;
    void query.fetchNextPage();
  }, [query]);

  const refresh = useCallback(async (): Promise<void> => {
    await query.refetch();
  }, [query]);

  const retryBannerVisible = error !== null && error.status >= 500;
  const isStale = entries.length > 0 && query.isFetching && !query.isFetchingNextPage;

  return {
    entries,
    totalParticipants: firstPage?.totalParticipants ?? null,
    resetInSeconds: firstPage?.resetInSeconds ?? null,
    isLoading: enabled ? query.isLoading : false,
    isLoadingMore: query.isFetchingNextPage,
    hasMore: Boolean(query.hasNextPage),
    loadMore,
    error,
    refresh,
    retryBannerVisible,
    isStale,
  };
}
