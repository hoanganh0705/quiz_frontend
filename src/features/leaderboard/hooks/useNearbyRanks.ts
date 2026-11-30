"use client";

import { useCallback, useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import {
  getNearbyRanks,
  type LeaderboardPeriod,
} from "@/features/leaderboard/services/leaderboard.service";

export interface NearbyRankEntry {
  readonly rank: number;
  readonly userId: string;
  readonly username: string;
  readonly xp: number;
}

export interface NearbyRanksData {
  readonly above: readonly NearbyRankEntry[];
  readonly me: NearbyRankEntry | null;
  readonly below: readonly NearbyRankEntry[];
}

export interface UseNearbyRanksResult extends NearbyRanksData {
  readonly isLoading: boolean;
  readonly error: ApiError | null;
  readonly retry: () => Promise<void>;
}

const EMPTY_LIST: readonly NearbyRankEntry[] = [];

function normalizeNearbyEntry(raw: unknown): NearbyRankEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.userId !== "string") return null;
  return {
    rank: Number(item.rank ?? 0),
    userId: item.userId,
    username: typeof item.username === "string" ? item.username : "Player",
    xp: Number(item.xp ?? 0),
  };
}

export function useNearbyRanks(
  period: LeaderboardPeriod,
  radius = 2,
  enabled = true,
): UseNearbyRanksResult {
  const { isAuthenticated } = useAuthState();
  const active = enabled && isAuthenticated;

  const query = useQuery<NearbyRanksData>({
    queryKey: LEADERBOARD_KEYS.nearby(period, radius),
    queryFn: async () => {
      const data = await getNearbyRanks({ period, radius });
      const record = data as
        | { above?: unknown[]; me?: unknown; below?: unknown[] }
        | undefined;
      const above = Array.isArray(record?.above)
        ? record.above
            .map(normalizeNearbyEntry)
            .filter((entry): entry is NearbyRankEntry => entry !== null)
        : [];
      const below = Array.isArray(record?.below)
        ? record.below
            .map(normalizeNearbyEntry)
            .filter((entry): entry is NearbyRankEntry => entry !== null)
        : [];
      const me = normalizeNearbyEntry(record?.me);
      return { above, me, below };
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
      above: EMPTY_LIST,
      me: null,
      below: EMPTY_LIST,
      isLoading: false,
      error: null,
      retry,
    };
  }

  return {
    above: query.data?.above ?? EMPTY_LIST,
    me: query.data?.me ?? null,
    below: query.data?.below ?? EMPTY_LIST,
    isLoading: query.isLoading,
    error,
    retry,
  };
}
