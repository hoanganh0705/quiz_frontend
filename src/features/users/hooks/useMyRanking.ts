"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { USERS_KEYS } from "@/features/users/query-keys";
import { getMyRanking } from "@/features/users/services/users.profile.service";

import type { UserRankingResponseDto } from "@/lib/api/generated/schemas";

export interface UseMyRankingReturn {
  ranking: UserRankingResponseDto | null;
  isLoading: boolean;
  error: Error | null;
}

export function useMyRanking(refreshInterval?: number): UseMyRankingReturn {
  const { isAuthenticated } = useAuthSession();

  const { data, error, isLoading } = useQuery({
    queryKey: USERS_KEYS.myRanking(),
    queryFn: () => getMyRanking(),
    enabled: isAuthenticated,
    refetchOnWindowFocus: true,
    refetchInterval: isAuthenticated ? refreshInterval : false,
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
    error: (error as Error) ?? null,
  };
}
