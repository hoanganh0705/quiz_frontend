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
  isLoading: boolean;
  error: ApiError | null;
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

  return {
    quizzes,
    isLoading: enabled && query.isLoading && !query.error,
    error,
    refresh,
  };
}
