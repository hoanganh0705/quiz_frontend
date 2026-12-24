"use client";

import { useUserControllerGetMyRanking } from "@/lib/api/generated/hooks/users/users";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { USERS_KEYS } from "@/features/users/query-keys";

import type { UserRankingResponseDto } from "@/lib/api/generated/schemas";

export interface UseMyRankingReturn {
  ranking: UserRankingResponseDto | null;
  isLoading: boolean;
  error: Error | null;
}

export function useMyRanking(refreshInterval?: number): UseMyRankingReturn {
  const { isAuthenticated } = useAuthSession();

  const { data, error, isLoading } = useUserControllerGetMyRanking<
    UserRankingResponseDto | null,
    Error
  >({
    query: {
      queryKey: USERS_KEYS.myRanking(),
      enabled: isAuthenticated,
      refetchOnWindowFocus: true,
      refetchInterval: isAuthenticated ? refreshInterval : false,
      select: (response) =>
        (response?.data as unknown as UserRankingResponseDto | undefined) ??
        null,
    },
  });

  if (!isAuthenticated) {
    return {
      ranking: null,
      isLoading: false,
      error: null,
    };
  }

  return {
    ranking: data ?? null,
    isLoading: isLoading && !error,
    error: error ?? null,
  };
}
