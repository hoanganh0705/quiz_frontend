"use client";

import { useMemo } from "react";

import { useCursorPaginated } from "@/lib/api";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";

import type { ApiError } from "@/lib/api";
import type {
  CursorFetcherArgs,
  CursorPage,
} from "@/lib/api/use-cursor-paginated.types";

export interface UseSocialCursorListOptions<T extends { id: string }> {
  key: readonly unknown[] | null;
  fetchPage: (cursor: string | null) => Promise<CursorPage<T>>;
  emptyOnNotFound?: boolean;
  emptyOnErrorCodes?: readonly string[];
}

export interface UseSocialCursorListResult<T extends { id: string }> {
  items: readonly T[];
  isLoading: boolean;
  isStale: boolean;
  hasMore: boolean;
  loadMore: () => void;
  error: ApiError | null;
  retry: () => Promise<void>;
  isEnabled: boolean;
}

const EMPTY_PAGE: CursorPage<never> = Object.freeze({
  items: [],
  nextCursor: null,
  hasNextPage: false,
  limit: 0,
});

const NOOP = () => undefined;
const RESOLVE_VOID = () => Promise.resolve();

export function singleCursorPage<T extends { id: string }>(
  items: readonly T[],
  limit = items.length,
): CursorPage<T> {
  return {
    items,
    nextCursor: null,
    hasNextPage: false,
    limit,
  };
}

export function useSocialCursorList<T extends { id: string }>({
  key,
  fetchPage,
  emptyOnNotFound = true,
  emptyOnErrorCodes,
}: UseSocialCursorListOptions<T>): UseSocialCursorListResult<T> {
  const { isAuthenticated } = useAuthSession();
  const effectiveKey = isAuthenticated ? key : null;
  const isEnabled = effectiveKey !== null;

  const fetcher = useMemo(
    () =>
      async ({
        cursor,
      }: CursorFetcherArgs<Record<string, never>>): Promise<CursorPage<T>> => {
        if (!isEnabled) {
          return EMPTY_PAGE as CursorPage<T>;
        }
        try {
          return await fetchPage(cursor);
        } catch (err) {
          if (emptyOnNotFound) {
            const apiErr = err as Partial<ApiError> | null;
            const matchesCode =
              apiErr?.code === "GLOBAL_NOT_FOUND" ||
              (typeof apiErr?.code === "string" &&
                emptyOnErrorCodes?.includes(apiErr.code) === true);
            if (apiErr && (matchesCode || apiErr.status === 404)) {
              return EMPTY_PAGE as CursorPage<T>;
            }
          }
          throw err;
        }
      },
    [isEnabled, fetchPage, emptyOnNotFound, emptyOnErrorCodes],
  );

  const result = useCursorPaginated<T, Record<string, never>>({
    key: effectiveKey ?? [],
    fetcher,
    params: {},
    paginationKind: "cursor",
    enabled: isEnabled,
  });

  if (!isEnabled) {
    return {
      items: [],
      isLoading: false,
      isStale: false,
      hasMore: false,
      loadMore: NOOP,
      error: null,
      retry: RESOLVE_VOID,
      isEnabled: false,
    };
  }

  return {
    items: result.items,
    isLoading: result.isLoading,
    isStale: false,
    hasMore: result.hasMore,
    loadMore: result.loadMore,
    error: result.error,
    retry: result.refresh,
    isEnabled: true,
  };
}
