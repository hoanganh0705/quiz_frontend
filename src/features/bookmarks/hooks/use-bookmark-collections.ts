"use client";

import { BOOKMARK_KEYS } from "@/features/bookmarks/query-keys";

import { useCollections } from "./useCollections";

import type { ApiError } from "@/lib/api";
import type { BookmarkCollectionResponseDto } from "@/lib/api/generated/schemas";

export const bookmarkCollectionsKey = () => BOOKMARK_KEYS.all;

export interface UseBookmarkCollectionsResult {
  collections: ReadonlyArray<BookmarkCollectionResponseDto>;
  isLoading: boolean;
  error: ApiError | null;
  mutate: () => Promise<unknown>;
}

/**
 * Thin compatibility adapter over `useCollections()` so every consumer shares
 * the single canonical `BOOKMARK_KEYS.list()` TanStack Query cache entry.
 */
export function useBookmarkCollections(): UseBookmarkCollectionsResult {
  const { items, isLoading, error, refresh } = useCollections();

  return {
    collections: items,
    isLoading: isLoading && !error,
    error,
    mutate: refresh,
  };
}
