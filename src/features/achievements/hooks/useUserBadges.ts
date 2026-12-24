"use client";

import { useCallback } from "react";

import { ApiError, coerceToApiError } from "@/lib/api";
import { useGetPublicAchievementProfile } from "@/lib/api/generated/hooks/achievements/achievements";
import { useResolvedQueryClient } from "@/providers/QueryProvider";

import {
  ACHIEVEMENT_CACHE_KEYS,
  toUserBadgeProfile,
  type AchievementErrorCode,
  type UserBadgeProfile,
} from "@/features/achievements/types";

import type { PublicAchievementProfileResponseDto } from "@/lib/api/generated/schemas";

export interface UseUserBadgesResult {
  profile: UserBadgeProfile | null;
  isLoading: boolean;
  error: ApiError | null;
  retry: () => Promise<void>;

  isStale: boolean;

  isPrivate: boolean;
}

const DISABLED_KEY = ["achievements", "user", "disabled", "badges"] as const;

export function useUserBadges(userId: string | null): UseUserBadgesResult {
  const queryClient = useResolvedQueryClient();
  const enabled = userId !== null;

  const { data, error, isLoading, isFetching, refetch } =
    useGetPublicAchievementProfile<UserBadgeProfile | null>(
      userId ?? "",
      {
        query: {
          queryKey: enabled
            ? ACHIEVEMENT_CACHE_KEYS.userBadges(userId)
            : DISABLED_KEY,
          enabled,
          retry: false,
          staleTime: 0,
          refetchOnWindowFocus: false,
          select: (response) =>
            toUserBadgeProfile(
              (response.data ?? null) as
                | PublicAchievementProfileResponseDto
                | null,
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
      profile: null,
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
    profile: data ?? null,
    isLoading,
    error: apiError,
    retry,
    isStale: data !== undefined && isFetching,
    isPrivate: String(apiError?.code ?? "") === "ACHIEVEMENT_FORBIDDEN",
  };
}

export type { UserBadgeProfile, AchievementErrorCode };
