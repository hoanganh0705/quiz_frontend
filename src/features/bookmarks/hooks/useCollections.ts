"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { listCollections } from "@/features/bookmarks/api";
import { BOOKMARK_KEYS } from "@/features/bookmarks/query-keys";
import { toBookmarkCollection } from "@/features/bookmarks/types";

import type {
  BookmarkCollection,
  BookmarkCollectionResponseDto,
} from "@/features/bookmarks/types";

export const BOOKMARK_COLLECTIONS_KEY = BOOKMARK_KEYS.list();

type ListCollectionsResponse = {
  data?: { items?: Array<Record<string, unknown>> };
};

export interface UseCollectionsResult {
  readonly items: readonly BookmarkCollection[];
  readonly collectionsMap: Map<string, BookmarkCollection>;
  readonly isLoading: boolean;
  readonly isLoadingMore: boolean;
  readonly isRevalidating: boolean;
  readonly error: ApiError | null;
  readonly hasMore: boolean;
  readonly hasNextPage: boolean;
  readonly loadMore: () => Promise<void>;
  readonly refresh: () => Promise<void>;
  readonly mutate: () => Promise<void>;
}

export function useCollections(): UseCollectionsResult {
  const { isAuthenticated } = useAuthState();

  const query = useQuery<readonly BookmarkCollection[]>(
    {
      queryKey: BOOKMARK_COLLECTIONS_KEY,
      queryFn: async () => {
        const result =
          (await listCollections()) as unknown as ListCollectionsResponse;
        const rawItems = result.data?.items ?? [];
        return rawItems.map((item) =>
          toBookmarkCollection(
            item as unknown as BookmarkCollectionResponseDto,
          ),
        );
      },
      enabled: isAuthenticated,
      refetchOnWindowFocus: true,
    },
    getQueryClient(),
  );

  const items = useMemo<readonly BookmarkCollection[]>(
    () => (isAuthenticated ? (query.data ?? []) : []),
    [isAuthenticated, query.data],
  );

  const collectionsMap = useMemo<Map<string, BookmarkCollection>>(() => {
    const map = new Map<string, BookmarkCollection>();
    for (const item of items) {
      map.set(item.collectionId, item);
    }
    return map;
  }, [items]);

  const error = useMemo<ApiError | null>(
    () => (isAuthenticated && query.error ? coerceToApiError(query.error) : null),
    [isAuthenticated, query.error],
  );

  const refresh = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) return;
    await query.refetch();
  }, [isAuthenticated, query]);

  // Backend GET /api/v1/bookmarks/collections returns all collections in one
  // response (non-paginated), so hasNextPage is always false.
  const loadMore = useCallback(async (): Promise<void> => {
    // No additional pages to fetch.
  }, []);

  return {
    items,
    collectionsMap,
    isLoading: isAuthenticated && query.isLoading,
    isLoadingMore: false,
    isRevalidating: isAuthenticated && query.isFetching && !query.isLoading,
    error,
    hasMore: false,
    hasNextPage: false,
    loadMore,
    refresh,
    mutate: refresh,
  };
}

export async function invalidateCollections(): Promise<void> {
  const qc = getQueryClient();
  await qc.invalidateQueries({ queryKey: BOOKMARK_KEYS.all });
}
