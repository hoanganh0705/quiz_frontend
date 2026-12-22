"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { listBookmarksInCollection } from "@/features/bookmarks/api";
import {
  collectionQuizzesKey,
  toCollectionQuiz,
} from "@/features/bookmarks/types";

import type {
  BookmarkedQuizResponseDto,
  CollectionQuiz,
} from "@/features/bookmarks/types";

export interface UseCollectionQuizzesResult {
  quizzes: readonly CollectionQuiz[];
  cursor: string | null;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: ApiError | null;
  loadMore: () => void;
  refresh: () => Promise<void>;
}

interface BookmarksListResponse {
  data?: {
    items?: Array<Record<string, unknown>>;
  };
}

export function useCollectionQuizzes(
  collectionId: string | null | undefined,
): UseCollectionQuizzesResult {
  const { isAuthenticated } = useAuthState();

  const enabled = Boolean(collectionId && isAuthenticated);
  const queryKey = useMemo(
    () =>
      enabled
        ? collectionQuizzesKey(collectionId!)
        : (["bookmark-collections", "quizzes", "disabled"] as const),
    [enabled, collectionId],
  );

  const query = useQuery<readonly CollectionQuiz[]>(
    {
      queryKey,
      queryFn: async () => {
        if (!collectionId) return [];
        const result = (await listBookmarksInCollection(
          collectionId,
        )) as unknown as BookmarksListResponse;
        const items = result.data?.items ?? [];
        return items.map((item) =>
          toCollectionQuiz(item as unknown as BookmarkedQuizResponseDto),
        );
      },
      enabled,
      refetchOnWindowFocus: true,
    },
    getQueryClient(),
  );

  const quizzes = query.data ?? [];
  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );

  const refresh = useCallback(async (): Promise<void> => {
    if (!enabled) return;
    await query.refetch();
  }, [enabled, query]);

  // Backend GET /api/v1/bookmarks/collections/:collectionId returns the full
  // collection in one response (non-paginated), so hasMore is always false.
  const loadMore = useCallback(() => {
    // No additional pages to load.
  }, []);

  return {
    quizzes,
    cursor: null,
    hasMore: false,
    isLoading: enabled && query.isLoading && !query.error,
    isLoadingMore: false,
    error,
    loadMore,
    refresh,
  };
}
