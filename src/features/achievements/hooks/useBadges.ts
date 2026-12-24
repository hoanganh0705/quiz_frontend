"use client";

import { useCallback } from "react";

import { ApiError, coerceToApiError } from "@/lib/api";
import { useListBadgeCatalog } from "@/lib/api/generated/hooks/achievements/achievements";
import { useResolvedQueryClient } from "@/providers/QueryProvider";

import {
  ACHIEVEMENT_CACHE_KEYS,
  DEFAULT_BADGE_CATALOG_FILTERS,
  toBadgeSummary,
  type AchievementErrorCode,
  type BadgeCatalogFilters,
  type BadgeSummary,
} from "@/features/achievements/types";

import type { BadgeCatalogItemResponseDto } from "@/lib/api/generated/schemas";
import type { NormalizedBadge } from "@/lib/realtime/dto-adapters";

export interface UseBadgesResult {
  badges: readonly BadgeSummary[];
  isLoading: boolean;
  error: ApiError | null;
  retry: () => Promise<void>;

  isStale: boolean;
}

export function useBadges(
  filters: BadgeCatalogFilters = DEFAULT_BADGE_CATALOG_FILTERS,
): UseBadgesResult {
  const queryClient = useResolvedQueryClient();

  const { data, error, isLoading, isFetching, refetch } =
    useListBadgeCatalog<BadgeSummary[]>(
      undefined,
      {
        query: {
          queryKey: ACHIEVEMENT_CACHE_KEYS.catalog(filters),
          retry: false,
          staleTime: 0,
          refetchOnWindowFocus: false,
          select: (response) =>
            (
              (response.data ?? []) as unknown as Array<
                BadgeCatalogItemResponseDto | NormalizedBadge
              >
            ).map(toBadgeSummary),
        },
      },
      queryClient,
    );

  const retry = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    badges: data ?? [],
    isLoading,
    error: error ? coerceToApiError(error) : null,
    retry,
    isStale: data !== undefined && isFetching,
  };
}

export type { BadgeSummary, BadgeCatalogFilters, AchievementErrorCode };
