"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { USERS_KEYS } from "@/features/users/query-keys";
import {
  getUserQuizAnalytics,
  type CreatorQuizAnalytics,
} from "@/features/users/services/users.profile.service";

export interface UseUserQuizAnalyticsResult {
  analytics: CreatorQuizAnalytics | null;
  isLoading: boolean;
  isStale: boolean;
  error: Error | null;
  isSelf: boolean;
}

const EMPTY: UseUserQuizAnalyticsResult = Object.freeze({
  analytics: null,
  isLoading: false,
  isStale: false,
  error: null,
  isSelf: false,
});

export function useUserQuizAnalytics(
  userId: string | null,
): UseUserQuizAnalyticsResult {
  const auth = useAuthSession();
  const viewerId = auth.currentUser?.userId ?? null;
  const isAuthenticated = auth.isAuthenticated;

  const isSelf =
    userId !== null &&
    viewerId !== null &&
    viewerId.toLowerCase() === userId.toLowerCase();

  const enabled = Boolean(isAuthenticated && isSelf && userId);

  const query = useQuery<CreatorQuizAnalytics | null>({
    queryKey:
      enabled && userId
        ? USERS_KEYS.quizAnalytics(userId)
        : USERS_KEYS.quizAnalyticsDisabled(),
    queryFn: () => getUserQuizAnalytics(userId as string),
    enabled,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });

  if (!isAuthenticated || userId === null) return EMPTY;
  if (!isSelf) return { ...EMPTY, isSelf: false };

  return {
    analytics: query.data ?? null,
    isLoading: query.isLoading && !query.error,
    isStale: Boolean(query.isFetching && query.data),
    error: (query.error as Error) ?? null,
    isSelf: true,
  };
}
