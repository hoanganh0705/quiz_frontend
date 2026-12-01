"use client";

import { useQuery } from "@tanstack/react-query";

import { getQueryClient } from "@/providers/QueryProvider";

import { ApiError, coerceToApiError } from "@/lib/api";

import { BOOKMARK_KEYS } from "@/features/bookmarks/query-keys";
import { searchBookmarks } from "@/features/bookmarks/services/bookmarks.service";

import type { SearchBookmarkItemDto } from "@/lib/api/generated/schemas";

export interface UseSearchBookmarksResult {
  items: readonly SearchBookmarkItemDto[];
  isLoading: boolean;
  error: ApiError | null;
}

export function useSearchBookmarks(
  query: string,
  limit = 12,
): UseSearchBookmarksResult {
  const trimmed = query.trim();
  const enabled = trimmed.length >= 2;

  const { data, isLoading, error } = useQuery(
    {
      queryKey: BOOKMARK_KEYS.search(trimmed),
      queryFn: async () => {
        const res = await searchBookmarks({ q: trimmed, limit });
        return res.data ?? [];
      },
      enabled,
      staleTime: 30_000,
    },
    getQueryClient(),
  );

  return {
    items: enabled ? (data ?? []) : [],
    isLoading: enabled && isLoading,
    error: error ? coerceToApiError(error) : null,
  };
}
