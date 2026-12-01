"use client";

import { useQuery } from "@tanstack/react-query";

import { getQueryClient } from "@/providers/QueryProvider";

import { ApiError, coerceToApiError } from "@/lib/api";

import { BOOKMARK_KEYS } from "@/features/bookmarks/query-keys";
import { getRecentBookmarks } from "@/features/bookmarks/services/bookmarks.service";

import type { RecentBookmarkItemDto } from "@/lib/api/generated/schemas";

export interface UseRecentBookmarksResult {
  items: readonly RecentBookmarkItemDto[];
  isLoading: boolean;
  error: ApiError | null;
}

export function useRecentBookmarks(limit = 6): UseRecentBookmarksResult {
  const { data, isLoading, error } = useQuery(
    {
      queryKey: BOOKMARK_KEYS.recent(limit),
      queryFn: async () => {
        const res = await getRecentBookmarks({ limit });
        return res.data ?? [];
      },
      staleTime: 60_000,
    },
    getQueryClient(),
  );

  return {
    items: data ?? [],
    isLoading,
    error: error ? coerceToApiError(error) : null,
  };
}
