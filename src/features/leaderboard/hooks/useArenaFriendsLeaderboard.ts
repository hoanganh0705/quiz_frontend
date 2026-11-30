"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import {
  getFriendLeaderboard,
  type LeaderboardPeriod,
} from "@/features/leaderboard/services/leaderboard.service";

export interface ArenaFriendEntry {
  readonly rank: number;
  readonly userId: string;
  readonly username: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly xp: number;
  readonly friendSince: string | null;
}

export interface ArenaFriendCurrentUserRank {
  readonly rank: number;
  readonly xp: number;
  readonly totalParticipants: number;
}

interface NormalizedFriendLeaderboard {
  readonly entries: readonly ArenaFriendEntry[];
  readonly currentUserRank: ArenaFriendCurrentUserRank | null;
  readonly totalParticipants: number;
  readonly isStale: boolean;
}

export interface UseArenaFriendsLeaderboardResult extends NormalizedFriendLeaderboard {
  readonly isAuthenticated: boolean;
  readonly isLoading: boolean;
  readonly error: ApiError | null;
  readonly retry: () => Promise<void>;
}

const DEFAULT_FRIENDS_LIMIT = 50;
const EMPTY_ENTRIES: readonly ArenaFriendEntry[] = [];

export function useArenaFriendsLeaderboard(
  period: LeaderboardPeriod,
  enabled = true,
): UseArenaFriendsLeaderboardResult {
  const { isAuthenticated } = useAuthState();
  const active = enabled && isAuthenticated;

  const query = useQuery<NormalizedFriendLeaderboard>({
    queryKey: LEADERBOARD_KEYS.friends(period, DEFAULT_FRIENDS_LIMIT),
    queryFn: async () => {
      const data = await getFriendLeaderboard(period, DEFAULT_FRIENDS_LIMIT);
      if (!data) {
        return {
          entries: [],
          currentUserRank: null,
          totalParticipants: 0,
          isStale: false,
        };
      }

      const entries: ArenaFriendEntry[] = Array.isArray(data.entries)
        ? data.entries.map((rawEntry) => {
            const entry = rawEntry as unknown as Record<string, unknown>;
            const rawDisplayName = entry.displayName;
            const display =
              typeof rawDisplayName === "string" &&
              rawDisplayName.trim().length > 0
                ? rawDisplayName
                : String(entry.username ?? "Friend");
            return {
              rank: Number(entry.rank ?? 0),
              userId: String(entry.userId ?? ""),
              username: String(entry.username ?? "friend"),
              displayName: display,
              avatarUrl:
                typeof entry.avatarUrl === "string" ? entry.avatarUrl : null,
              xp: Number(entry.xp ?? 0),
              friendSince:
                typeof entry.friendSince === "string"
                  ? entry.friendSince
                  : null,
            };
          })
        : [];

      const rawMe = data.currentUserRank as unknown as Record<
        string,
        unknown
      > | null;
      const currentUserRank: ArenaFriendCurrentUserRank | null =
        rawMe && typeof rawMe === "object" && rawMe.rank !== undefined
          ? {
              rank: Number(rawMe.rank),
              xp: Number(rawMe.xp ?? 0),
              totalParticipants: Number(
                rawMe.totalParticipants ?? data.totalParticipants ?? 0,
              ),
            }
          : null;

      return {
        entries,
        currentUserRank,
        totalParticipants: Number(data.totalParticipants ?? entries.length),
        isStale: Boolean(data.isStale),
      };
    },
    enabled: active,
    refetchOnWindowFocus: true,
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );
  const retry = useCallback(async () => {
    if (!active) return;
    await query.refetch();
  }, [active, query]);

  if (!active) {
    return {
      isAuthenticated,
      entries: EMPTY_ENTRIES,
      currentUserRank: null,
      totalParticipants: 0,
      isStale: false,
      isLoading: false,
      error: null,
      retry,
    };
  }

  return {
    isAuthenticated,
    entries: query.data?.entries ?? EMPTY_ENTRIES,
    currentUserRank: query.data?.currentUserRank ?? null,
    totalParticipants: query.data?.totalParticipants ?? 0,
    isStale: Boolean(query.data?.isStale) || (query.data !== undefined && query.isFetching),
    isLoading: query.isLoading,
    error,
    retry,
  };
}
