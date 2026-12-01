export type AnalyticsPeriod = "week" | "month" | "all";

export const ANALYTICS_VALID_PERIODS = [
  "week",
  "month",
  "all",
] as const satisfies readonly AnalyticsPeriod[];

export const ANALYTICS_DEFAULT_PERIOD: AnalyticsPeriod = "week";

export const ANALYTICS_PERIOD_URL_PARAM_KEY = "period" as const;

export function isAnalyticsPeriod(value: unknown): value is AnalyticsPeriod {
  return (
    typeof value === "string" &&
    (ANALYTICS_VALID_PERIODS as readonly string[]).includes(value)
  );
}

export function coerceAnalyticsPeriod(
  value: string | string[] | null | undefined,
): AnalyticsPeriod {
  if (typeof value === "string" && isAnalyticsPeriod(value)) {
    return value;
  }
  return ANALYTICS_DEFAULT_PERIOD;
}

export const ANALYTICS_PERIOD_LABELS: Record<AnalyticsPeriod, string> = {
  week: "This week",
  month: "This month",
  all: "All time",
};

export type AnalyticsKind = "leaderboard";

export const ANALYTICS_KINDS: readonly AnalyticsKind[] = [
  "leaderboard",
] as const;

export interface FriendLeaderboardEntryDto {
  readonly rank: number;
  readonly userId: string;
  readonly username: string;
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
  readonly xp: number;
  readonly friendSince: string;
}

export type FriendLeaderboardPeriod = "weekly" | "monthly" | "all_time";

export const FRIEND_LEADERBOARD_PERIODS: readonly FriendLeaderboardPeriod[] = [
  "weekly",
  "monthly",
  "all_time",
] as const;

export interface FriendLeaderboardDto {
  readonly period: FriendLeaderboardPeriod;
  readonly entries: readonly FriendLeaderboardEntryDto[];
  readonly currentUserRank: { rank: number; xp: number } | null;
  readonly totalParticipants: number;
  readonly staleAt?: string;
  readonly isStale?: boolean;
}

export function mapAnalyticsPeriodToLeaderboardPeriod(
  period: AnalyticsPeriod,
): FriendLeaderboardPeriod {
  switch (period) {
    case "week":
      return "weekly";
    case "month":
      return "monthly";
    case "all":
      return "all_time";
  }
}
