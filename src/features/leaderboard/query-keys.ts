import type { LeaderboardPeriod } from "./services/leaderboard.service";
import type { TopMoversPeriod } from "./hooks/useTopMovers";

export const LEADERBOARD_KEYS = {
  all: ["leaderboard"] as const,

  lists: () => [...LEADERBOARD_KEYS.all, "list"] as const,

  list: (period: LeaderboardPeriod, limit: number) =>
    [...LEADERBOARD_KEYS.lists(), period, { limit }] as const,

  myRank: () => [...LEADERBOARD_KEYS.all, "me", "rank"] as const,

  myPercentile: (period: LeaderboardPeriod) =>
    [...LEADERBOARD_KEYS.all, "me", "percentile", period] as const,

  myMovement: (period: LeaderboardPeriod) =>
    [...LEADERBOARD_KEYS.all, "me", "movement", period] as const,

  myHistory: (period: LeaderboardPeriod) =>
    [...LEADERBOARD_KEYS.all, "me", "history", period] as const,

  myMilestones: () => [...LEADERBOARD_KEYS.all, "me", "milestones"] as const,

  nearby: (period: LeaderboardPeriod, radius: number) =>
    [...LEADERBOARD_KEYS.all, "me", "nearby", period, radius] as const,

  friends: (period: LeaderboardPeriod, limit: number) =>
    [...LEADERBOARD_KEYS.all, "friends", period, limit] as const,

  distribution: (period: LeaderboardPeriod) =>
    [...LEADERBOARD_KEYS.all, "distribution", period] as const,

  topMovers: (period: TopMoversPeriod) =>
    [...LEADERBOARD_KEYS.all, "top-movers", period] as const,

  liveWinners: () => [...LEADERBOARD_KEYS.all, "recent-winners"] as const,

  dossier: (userId: string, period: LeaderboardPeriod) =>
    [...LEADERBOARD_KEYS.all, "dossier", userId, period] as const,

  user: (userId: string) =>
    [...LEADERBOARD_KEYS.all, "user", userId] as const,
} as const;
