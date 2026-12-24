"use client";

import { useMemo } from "react";

import { ApiError, useCursorPaginated } from "@/lib/api";
import { getMyAchievementHistory } from "@/lib/api/generated/hooks/achievements/achievements";

import {
  ACHIEVEMENT_CACHE_KEYS,
  DEFAULT_ACHIEVEMENT_HISTORY_FILTERS,
  toAchievementHistoryEntry,
  type AchievementErrorCode,
  type AchievementHistoryEntry,
  type AchievementHistoryFilters,
} from "@/features/achievements/types";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";

import type { OffsetFetcherArgs } from "@/lib/api/use-cursor-paginated.types";

export interface UseAchievementHistoryResult {
  items: readonly AchievementHistoryEntry[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  error: ApiError | null;
  refresh: () => Promise<void>;

  isStale: boolean;
}

const DEFAULT_LIMIT = 20;

export function useAchievementHistory(
  filters: Partial<AchievementHistoryFilters> = DEFAULT_ACHIEVEMENT_HISTORY_FILTERS,
): UseAchievementHistoryResult {
  const { bootstrapState } = useAuthSession();
  const isAuthenticated = bootstrapState === "authenticated";

  const key = useMemo(
    () =>
      !isAuthenticated
        ? (["achievements", "me", "history", "disabled"] as const)
        : ACHIEVEMENT_CACHE_KEYS.history({
            page: filters.page,
            limit: filters.limit,
            category: filters.category,
          }),
    [isAuthenticated, filters.page, filters.limit, filters.category],
  );

  const fetcher = useMemo(
    () =>
      async ({ page, signal }: OffsetFetcherArgs<AchievementHistoryFilters>) => {
        if (!isAuthenticated) {
          return {
            items: [] as readonly AchievementHistoryEntry[],
            page,
            total: 0,
            hasMore: false,
            limit: 0,
          };
        }

        const limit = filters.limit ?? DEFAULT_LIMIT;
        const offset = (page - 1) * limit;

        const response = await getMyAchievementHistory(
          { offset, limit },
          signal,
        );
        const items = response.data ?? [];
        const pagination = response.meta?.pagination;

        const entries = items.map(toAchievementHistoryEntry);
        return {
          items: entries,
          page: pagination?.page ?? page,
          total: pagination?.total ?? entries.length,
          hasMore: pagination?.hasMore ?? false,
          limit: pagination?.limit ?? limit,
        };
      },
    [isAuthenticated, filters.limit],
  );

  const result = useCursorPaginated<
    AchievementHistoryEntry,
    AchievementHistoryFilters
  >({
    key,
    fetcher,
    params: {
      page: filters.page,
      limit: filters.limit,
      category: filters.category,
    },
    paginationKind: "offset",
    enabled: isAuthenticated,
  });

  const isStale = result.items.length > 0 && result.isLoading;

  if (!isAuthenticated) {
    return {
      items: [],
      isLoading: false,
      isLoadingMore: false,
      hasMore: false,
      loadMore: () => {
        /* no-op */
      },
      error: null,
      refresh: async () => {
        /* no-op */
      },
      isStale: false,
    };
  }

  return {
    items: result.items,
    isLoading: result.isLoading,
    isLoadingMore: result.isLoadingMore,
    hasMore: result.hasMore,
    loadMore: result.loadMore,
    error: result.error as ApiError | null,
    refresh: result.refresh,
    isStale,
  };
}

export type {
  AchievementHistoryEntry,
  AchievementHistoryFilters,
  AchievementErrorCode,
};
