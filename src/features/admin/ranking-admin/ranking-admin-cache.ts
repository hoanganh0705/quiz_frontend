"use client";

import { getQueryClient } from "@/providers/QueryProvider";

import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import { myRankingKey } from "@/features/users/types/user-analytics.types";

export { LEADERBOARD_KEYS };

export type RankingLeaderboardKey = ReturnType<typeof LEADERBOARD_KEYS.list>;

export type RankingUserKey = ReturnType<typeof LEADERBOARD_KEYS.user>;

export async function invalidateRankingCaches(options?: {
  skipLeaderboard?: boolean;
  skipUserSummary?: boolean;
}): Promise<void> {
  const { skipLeaderboard = false, skipUserSummary = false } = options ?? {};

  const qc = getQueryClient();
  const invalidations: Promise<void>[] = [];
  if (!skipUserSummary) {
    invalidations.push(
      qc.invalidateQueries({ queryKey: LEADERBOARD_KEYS.myRank() }),
      qc.invalidateQueries({ queryKey: [...LEADERBOARD_KEYS.all, "me"] }),
      qc.invalidateQueries({ queryKey: myRankingKey() }),
    );
  }
  if (!skipLeaderboard) {
    invalidations.push(
      qc.invalidateQueries({ queryKey: LEADERBOARD_KEYS.lists() }),
      qc.invalidateQueries({ queryKey: LEADERBOARD_KEYS.all }),
    );
  }
  await Promise.all(invalidations);
}

export async function invalidateUserRankingCache(
  userId: string,
): Promise<void> {
  const qc = getQueryClient();
  await Promise.all([
    qc.invalidateQueries({ queryKey: LEADERBOARD_KEYS.user(userId) }),
    qc.invalidateQueries({
      queryKey: [...LEADERBOARD_KEYS.all, "dossier", userId],
    }),
  ]);
}
