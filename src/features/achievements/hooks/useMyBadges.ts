"use client";

import { useCallback } from "react";

import { ApiError, coerceToApiError } from "@/lib/api";
import { useListMyBadges } from "@/lib/api/generated/hooks/achievements/achievements";
import { useResolvedQueryClient } from "@/providers/QueryProvider";

import {
  ACHIEVEMENT_CACHE_KEYS,
  toEarnedBadge,
  type AchievementErrorCode,
  type EarnedBadge,
} from "@/features/achievements/types";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";

import type { MyBadgeItemDto } from "@/lib/api/generated/schemas";
import type { NormalizedBadge } from "@/lib/realtime/dto-adapters";

export interface UseMyBadgesResult {
  badges: readonly EarnedBadge[];
  isLoading: boolean;
  error: ApiError | null;
  retry: () => Promise<void>;

  isStale: boolean;
}

const DISABLED_KEY = ["achievements", "me", "badges", "disabled"] as const;

export function useMyBadges(): UseMyBadgesResult {
  const queryClient = useResolvedQueryClient();
  const { bootstrapState } = useAuthSession();
  const isAuthenticated = bootstrapState === "authenticated";

  const { data, error, isLoading, isFetching, refetch } =
    useListMyBadges<EarnedBadge[]>(
      undefined,
      {
        query: {
          queryKey: isAuthenticated
            ? ACHIEVEMENT_CACHE_KEYS.myBadges()
            : DISABLED_KEY,
          enabled: isAuthenticated,
          retry: false,
          staleTime: 0,
          refetchOnWindowFocus: false,
          select: (response) =>
            (
              (response.data ?? []) as unknown as Array<
                MyBadgeItemDto | NormalizedBadge
              >
            )
              .map((entry) => toEarnedBadge(entry))
              .filter((entry): entry is EarnedBadge => entry !== null),
        },
      },
      queryClient,
    );

  const retry = useCallback(async () => {
    if (!isAuthenticated) return;
    await refetch();
  }, [isAuthenticated, refetch]);

  if (!isAuthenticated) {
    return {
      badges: [],
      isLoading: false,
      error: null,
      retry: async () => {
        /* no-op */
      },
      isStale: false,
    };
  }

  return {
    badges: data ?? [],
    isLoading,
    error: error ? coerceToApiError(error) : null,
    retry,
    isStale: data !== undefined && isFetching,
  };
}

export type { EarnedBadge, AchievementErrorCode };
