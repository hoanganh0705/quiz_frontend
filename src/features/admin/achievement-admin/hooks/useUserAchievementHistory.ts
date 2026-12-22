"use client";

import { useCallback, useMemo } from "react";

import { useInfiniteQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import {
  getUserAchievementHistory,
  type UserAchievementHistoryPageResponse,
} from "@/features/achievements/services/achievements.service";

import { validateUserId } from "../validation";

import type { AdminAchievementHistoryItemDto } from "@/lib/api/generated/schemas";

const DEFAULT_LIMIT = 20;
const ADMIN_HISTORY_CACHE_KEY = "admin-achievement-history" as const;

export interface UseUserAchievementHistoryResult {
  readonly history: readonly AdminAchievementHistoryItemDto[];
  readonly hasMore: boolean;
  readonly isLoading: boolean;
  readonly isLoadingMore: boolean;
  readonly error: ApiError | null;
  readonly rateLimitedUntil: string | null;
  readonly mutate: () => void;
  readonly loadMore: () => void;
}

export function useUserAchievementHistory(
  userId: string | null,
): UseUserAchievementHistoryResult {
  const isDisabled = userId === null || validateUserId(userId).ok === false;

  const queryKey = useMemo(
    () =>
      isDisabled
        ? ([ADMIN_HISTORY_CACHE_KEY, "disabled"] as const)
        : ([ADMIN_HISTORY_CACHE_KEY, userId] as const),
    [isDisabled, userId],
  );

  const queryClient = getQueryClient();
  const query = useInfiniteQuery<
    UserAchievementHistoryPageResponse,
    ApiError,
    { pages: UserAchievementHistoryPageResponse[]; pageParams: number[] },
    typeof queryKey,
    number
  >(
    {
      queryKey,
      initialPageParam: 0,
      queryFn: async ({ pageParam }) => {
        if (isDisabled || !userId) {
          return { items: [] };
        }
        return getUserAchievementHistory(userId, {
          offset: pageParam * DEFAULT_LIMIT,
          limit: DEFAULT_LIMIT,
        });
      },
      getNextPageParam: (lastPage, allPages) => {
        if (lastPage.pagination?.hasMore) {
          return allPages.length;
        }
        return undefined;
      },
      enabled: !isDisabled,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    queryClient,
  );

  const history = useMemo<readonly AdminAchievementHistoryItemDto[]>(() => {
    if (!query.data?.pages) return [];
    const seen = new Set<string>();
    const merged: AdminAchievementHistoryItemDto[] = [];
    for (const page of query.data.pages) {
      for (const item of page.items) {
        if (!seen.has(item.userBadgeId)) {
          seen.add(item.userBadgeId);
          merged.push(item);
        }
      }
    }
    return merged;
  }, [query.data]);

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );

  const rateLimitedUntil = useMemo<string | null>(() => {
    if (error?.status !== 429) return null;
    const retryAfter = (
      error.data as { extensions?: { retryAfter?: number | string } } | undefined
    )?.extensions?.retryAfter;
    if (typeof retryAfter === "number" && Number.isFinite(retryAfter)) {
      const baseTime = query.errorUpdatedAt || 0;
      return baseTime > 0
        ? new Date(baseTime + retryAfter * 1000).toISOString()
        : null;
    }
    if (typeof retryAfter === "string" && retryAfter.length > 0) {
      return retryAfter;
    }
    return null;
  }, [error, query.errorUpdatedAt]);

  const loadMore = useCallback(() => {
    if (
      !isDisabled &&
      query.hasNextPage &&
      !query.isFetching &&
      !query.isFetchingNextPage
    ) {
      void query.fetchNextPage();
    }
  }, [isDisabled, query]);

  const mutate = useCallback(() => {
    if (!isDisabled) {
      void query.refetch();
    }
  }, [isDisabled, query]);

  return {
    history,
    hasMore: Boolean(!isDisabled && query.hasNextPage),
    isLoading: !isDisabled && query.isLoading,
    isLoadingMore: !isDisabled && query.isFetchingNextPage,
    error,
    rateLimitedUntil,
    mutate,
    loadMore,
  };
}
