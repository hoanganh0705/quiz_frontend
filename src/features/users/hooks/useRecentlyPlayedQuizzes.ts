"use client";

import { useCallback } from "react";

import { useQuery } from "@tanstack/react-query";

import { getUsers } from "@/lib/api";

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

const RECENT_LIMIT = 4;
const EMPTY_ITEMS: readonly RecentlyPlayedQuiz[] = [];

export function useRecentlyPlayedQuizzes() {
  const { isAuthenticated } = useAuthSession();

  const { data, isLoading, refetch } = useQuery({
    queryKey: USERS_KEYS.recentlyPlayed(RECENT_LIMIT),
    queryFn: async () => {
      try {
        const envelope =
          await getUsers().userControllerGetRecentlyPlayedQuizzes({
            limit: RECENT_LIMIT,
          });
        const pages = (envelope?.data ?? []) as unknown as RecentlyPlayedPageWire[];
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
      } catch {
        return {
          items: [] as RecentlyPlayedQuiz[],
          hasMore: false,
        };
      }
    },
    enabled: isAuthenticated,
  });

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
