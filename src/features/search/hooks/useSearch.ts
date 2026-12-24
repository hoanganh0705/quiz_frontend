"use client";

import { useCallback, useMemo } from "react";

import { keepPreviousData, useQueryClient } from "@tanstack/react-query";

import { ApiError, isApiError } from "@/lib/api";
import { inspectEnvelope } from "@/lib/api/core/unwrap";
import { useSearchControllerGetSearchResults } from "@/lib/api/generated/hooks/search/search";

import {
  DEFAULT_SEARCH_DEBOUNCE_MS,
  DEFAULT_SEARCH_QUERY_PARAMS,
} from "@/features/search/types/search.types";
import {
  SEARCH_MIN_QUERY_LENGTH,
  adaptWireToFeature,
  mapApiErrorToSearchCode,
} from "@/features/search/utils/search-adapter";

import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

import type {
  SearchGroup,
  SearchQueryParams,
  SearchQueryState,
  SearchResponseDto,
} from "@/features/search/types/search.types";
import type { SearchResponseDto as SearchResponseWireDto } from "@/lib/api/generated/schemas/searchResponseDto";

export { SEARCH_MIN_QUERY_LENGTH };

export const SEARCH_MAX_LIMIT = 20;

export const SEARCH_DEFAULT_LIMIT = 20;

export interface UseSearchResult {
  groups: SearchResponseDto["groups"] | null;
  query: string;
  debouncedQuery: string;
  state: SearchQueryState;
  isLoading: boolean;
  isStale: boolean;
  error: ApiError | null;
  hasResults: boolean;
  retry: () => Promise<void>;
  cancel: () => void;
}

export function useSearch(
  params: SearchQueryParams = DEFAULT_SEARCH_QUERY_PARAMS,
  options: { debounceMs?: number } = {},
): UseSearchResult {
  const queryClient = useQueryClient();
  const debounceMs = options.debounceMs ?? DEFAULT_SEARCH_DEBOUNCE_MS;

  const trimmedQuery = useMemo(() => (params.q ?? "").trim(), [params.q]);
  const { debouncedValue: debouncedQuery } = useDebouncedValue(
    trimmedQuery,
    debounceMs,
  );

  const clampedLimit = useMemo(() => {
    if (typeof params.limit !== "number") return undefined;
    return Math.min(Math.max(1, params.limit), SEARCH_MAX_LIMIT);
  }, [params.limit]);

  const isActive = debouncedQuery.length >= SEARCH_MIN_QUERY_LENGTH;

  const queryParams = useMemo(
    () => ({
      q: debouncedQuery,
      ...(clampedLimit !== undefined ? { limit: clampedLimit } : {}),
    }),
    [debouncedQuery, clampedLimit],
  );

  const query = useSearchControllerGetSearchResults<
    SearchResponseDto["groups"],
    unknown
  >(queryParams, {
    query: {
      enabled: isActive,
      retry: false,
      placeholderData: keepPreviousData,
      select: (raw) => {
        const unwrapped = inspectEnvelope<SearchResponseWireDto>(raw);
        const wire: SearchResponseWireDto | null =
          unwrapped.kind === "envelope" && unwrapped.value
            ? unwrapped.value
            : unwrapped.kind === "passthrough"
              ? (unwrapped.value as SearchResponseWireDto)
              : null;

        return wire ? adaptWireToFeature(wire).groups : {};
      },
    },
  });

  const error = useMemo<ApiError | null>(() => {
    if (!isActive || !query.error) return null;
    const cause = query.error;
    if (isApiError(cause)) {
      const searchCode = mapApiErrorToSearchCode(cause, debouncedQuery.length);
      return cause.withCode(searchCode);
    }
    return ApiError.fromInput({
      status: 0,
      code: "GLOBAL_INTERNAL_ERROR",
      message: cause instanceof Error ? cause.message : "Unknown search error",
    });
  }, [isActive, query.error, debouncedQuery.length]);

  const groups = isActive && !error ? (query.data ?? null) : null;
  const isLoading = isActive && query.isFetching;
  const isStale = isLoading && groups !== null;

  const state: SearchQueryState = useMemo(() => {
    if (error) return "error";
    if (isLoading && groups !== null) return "stale";
    if (isLoading) return "fetching";
    if (!isActive) return "idle";
    if (groups !== null && Object.keys(groups).length === 0) return "empty";
    if (groups !== null) return "success";
    return "idle";
  }, [error, isLoading, groups, isActive]);

  const hasResults = useMemo(() => {
    if (!groups) return false;
    return Object.values(groups).some(
      (g) => (g as SearchGroup<unknown>).items.length > 0,
    );
  }, [groups]);

  const { refetch, queryKey } = query;

  const retry = useCallback(async () => {
    if (!isActive) return;
    await refetch();
  }, [isActive, refetch]);

  const cancel = useCallback(() => {
    void queryClient.cancelQueries({ queryKey });
  }, [queryClient, queryKey]);

  return {
    groups,
    query: trimmedQuery,
    debouncedQuery,
    state,
    isLoading,
    isStale,
    error,
    hasResults,
    retry,
    cancel,
  };
}
