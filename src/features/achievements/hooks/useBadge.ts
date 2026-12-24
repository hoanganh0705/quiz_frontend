"use client";

import { useCallback } from "react";

import { ApiError, coerceToApiError } from "@/lib/api";
import { useGetBadgeDetails } from "@/lib/api/generated/hooks/achievements/achievements";
import { useResolvedQueryClient } from "@/providers/QueryProvider";

import {
  ACHIEVEMENT_CACHE_KEYS,
  toBadgeDetail,
  type AchievementErrorCode,
  type BadgeDetail,
} from "@/features/achievements/types";

import type { BadgeDetailsResponseDto } from "@/lib/api/generated/schemas";

export interface UseBadgeResult {
  badge: BadgeDetail | null;
  isLoading: boolean;
  error: ApiError | null;
  retry: () => Promise<void>;

  isStale: boolean;

  isPrivate: boolean;
}

const DISABLED_KEY = ["achievements", "badge", "disabled"] as const;

export function useBadge(code: string | null): UseBadgeResult {
  const queryClient = useResolvedQueryClient();
  const enabled = code !== null;

  const { data, error, isLoading, isFetching, refetch } =
    useGetBadgeDetails<BadgeDetail | null>(
      code ?? "",
      {
        query: {
          queryKey: enabled ? ACHIEVEMENT_CACHE_KEYS.detail(code) : DISABLED_KEY,
          enabled,
          retry: false,
          staleTime: 0,
          refetchOnWindowFocus: false,
          select: (response) =>
            toBadgeDetail(
              (response.data ?? null) as BadgeDetailsResponseDto | null,
            ),
        },
      },
      queryClient,
    );

  const retry = useCallback(async () => {
    if (!enabled) return;
    await refetch();
  }, [enabled, refetch]);

  if (!enabled) {
    return {
      badge: null,
      isLoading: false,
      error: null,
      retry: async () => {
        /* no-op */
      },
      isStale: false,
      isPrivate: false,
    };
  }

  const apiError = error ? coerceToApiError(error) : null;

  return {
    badge: data ?? null,
    isLoading,
    error: apiError,
    retry,
    isStale: data !== undefined && isFetching,
    isPrivate: String(apiError?.code ?? "") === "BADGE_HIDDEN",
  };
}

export type { BadgeDetail, AchievementErrorCode };
