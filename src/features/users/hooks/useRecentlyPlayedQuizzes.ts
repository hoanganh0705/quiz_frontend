"use client";

import { useCallback } from "react";

import { useUserControllerGetRecentlyPlayedQuizzes } from "@/lib/api/generated/hooks/users/users";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { USERS_KEYS } from "@/features/users/query-keys";

export interface RecentlyPlayedQuiz {
  id: string;
  quizId: string;
  quizTitle: string;
  slug: string;
  difficulty: "easy" | "medium" | "hard";
  imageUrl: string | null;
  playedAt: string;
  scorePercent: number;
}

interface RecentlyPlayedPageWire {
  items: Array<Omit<RecentlyPlayedQuiz, "id">>;
  pagination?: {
    hasNextPage?: boolean;
  };
}

interface RecentlyPlayedResult {
  items: RecentlyPlayedQuiz[];
  hasMore: boolean;
}

const RECENT_LIMIT = 4;
const EMPTY_ITEMS: readonly RecentlyPlayedQuiz[] = [];

export function useRecentlyPlayedQuizzes() {
  const { isAuthenticated } = useAuthSession();

  const { data, isLoading, refetch } =
    useUserControllerGetRecentlyPlayedQuizzes<RecentlyPlayedResult>(
      { limit: RECENT_LIMIT },
      {
        query: {
          queryKey: USERS_KEYS.recentlyPlayed(RECENT_LIMIT),
          enabled: isAuthenticated,
          retry: false,
          select: (envelope) => {
            const pages = (envelope?.data ??
              []) as unknown as RecentlyPlayedPageWire[];
            const firstPage = pages[0];
            const items: RecentlyPlayedQuiz[] = (firstPage?.items ?? []).map(
              (item) => ({
                id: item.quizId,
                quizId: item.quizId,
                quizTitle: item.quizTitle,
                slug: item.slug,
                difficulty: item.difficulty,
                imageUrl: item.imageUrl,
                playedAt: item.playedAt,
                scorePercent: item.scorePercent,
              }),
            );
            return {
              items,
              hasMore: Boolean(firstPage?.pagination?.hasNextPage),
            };
          },
        },
      },
    );

  const refresh = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) return;
    await refetch();
  }, [isAuthenticated, refetch]);

  const loadMore = useCallback((): void => {
    // Recently played rail renders the latest 4 items only.
  }, []);

  return {
    items: isAuthenticated ? (data?.items ?? EMPTY_ITEMS) : EMPTY_ITEMS,
    isLoading: isAuthenticated ? isLoading : false,
    hasMore: isAuthenticated ? (data?.hasMore ?? false) : false,
    refresh,
    loadMore,
  };
}
