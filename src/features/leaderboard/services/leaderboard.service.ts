import { unwrapEnvelope } from "@/lib/api";
import {
  rankingControllerGetGlobalLeaderboard,
  rankingControllerGetLeaderboardDistribution,
  rankingControllerGetMyPercentile,
  rankingControllerGetMyRank,
  rankingControllerGetMyRankMovement,
  rankingControllerGetMyRankingHistory,
  rankingControllerGetMyRankingMilestones,
  rankingControllerGetNearbyRanks,
  rankingControllerGetRecentWinners,
  rankingControllerGetTopMovers,
  rankingControllerGetUserRank,
  rankingControllerGetUserRankingHistory,
} from "@/lib/api/generated/hooks/leaderboards/leaderboards";
import { socialControllerGetFriendLeaderboard } from "@/lib/api/generated/hooks/social/social";

import type {
  FriendLeaderboardDto,
  RankingControllerGetGlobalLeaderboardPeriod,
  RankingControllerGetLeaderboardDistributionParams,
  RankingControllerGetMyPercentileParams,
  RankingControllerGetMyRankingHistoryParams,
  RankingControllerGetMyRankMovementParams,
  RankingControllerGetNearbyRanksParams,
  RankingControllerGetTopMoversParams,
  RankingControllerGetUserRankingHistoryParams,
} from "@/lib/api/generated/schemas";

export type RankingControllerGetGlobalLeaderboardResult = Awaited<
  ReturnType<typeof rankingControllerGetGlobalLeaderboard>
>;

type RankingControllerGetLeaderboardDistributionResult = Awaited<
  ReturnType<typeof rankingControllerGetLeaderboardDistribution>
>;
type RankingControllerGetMyPercentileResult = Awaited<
  ReturnType<typeof rankingControllerGetMyPercentile>
>;
type RankingControllerGetMyRankingHistoryResult = Awaited<
  ReturnType<typeof rankingControllerGetMyRankingHistory>
>;
type RankingControllerGetMyRankingMilestonesResult = Awaited<
  ReturnType<typeof rankingControllerGetMyRankingMilestones>
>;
type RankingControllerGetMyRankMovementResult = Awaited<
  ReturnType<typeof rankingControllerGetMyRankMovement>
>;
type RankingControllerGetMyRankResult = Awaited<
  ReturnType<typeof rankingControllerGetMyRank>
>;
type RankingControllerGetNearbyRanksResult = Awaited<
  ReturnType<typeof rankingControllerGetNearbyRanks>
>;
type RankingControllerGetRecentWinnersResult = Awaited<
  ReturnType<typeof rankingControllerGetRecentWinners>
>;
type RankingControllerGetTopMoversResult = Awaited<
  ReturnType<typeof rankingControllerGetTopMovers>
>;
type RankingControllerGetUserRankingHistoryResult = Awaited<
  ReturnType<typeof rankingControllerGetUserRankingHistory>
>;
type RankingControllerGetUserRankResult = Awaited<
  ReturnType<typeof rankingControllerGetUserRank>
>;

export type LeaderboardPeriod = RankingControllerGetGlobalLeaderboardPeriod;

export interface GetLeaderboardWithPaginationParams {
  limit: number;
  offset: number;
}

export async function getLeaderboardWithPagination(
  period: LeaderboardPeriod,
  params: GetLeaderboardWithPaginationParams,
): Promise<RankingControllerGetGlobalLeaderboardResult["data"]> {
  const response = await rankingControllerGetGlobalLeaderboard({
    period,
    limit: params.limit,
    offset: params.offset,
  });
  return unwrapEnvelope(
    response,
    "Leaderboard response missing data envelope",
  );
}

export async function getMyRank(): Promise<
  RankingControllerGetMyRankResult["data"]
> {
  const response = await rankingControllerGetMyRank();
  return unwrapEnvelope(response, "My rank response missing data envelope");
}

export async function getMyPercentile(
  params?: RankingControllerGetMyPercentileParams,
): Promise<RankingControllerGetMyPercentileResult["data"]> {
  const response = await rankingControllerGetMyPercentile(params);
  return response.data ?? undefined;
}

export async function getMyRankMovement(
  params?: RankingControllerGetMyRankMovementParams,
): Promise<RankingControllerGetMyRankMovementResult["data"]> {
  const response = await rankingControllerGetMyRankMovement(params);
  return response.data ?? undefined;
}

export async function getMyRankingHistory(
  params?: RankingControllerGetMyRankingHistoryParams,
): Promise<RankingControllerGetMyRankingHistoryResult["data"]> {
  const response = await rankingControllerGetMyRankingHistory(params);
  return unwrapEnvelope(
    response,
    "Ranking history response missing data envelope",
  );
}

export async function getMyRankingMilestones(): Promise<
  RankingControllerGetMyRankingMilestonesResult["data"]
> {
  const response = await rankingControllerGetMyRankingMilestones();
  return unwrapEnvelope(
    response,
    "Ranking milestones response missing data envelope",
  );
}

export async function getNearbyRanks(
  params?: RankingControllerGetNearbyRanksParams,
): Promise<RankingControllerGetNearbyRanksResult["data"]> {
  const response = await rankingControllerGetNearbyRanks(params);
  return unwrapEnvelope(
    response,
    "Nearby ranks response missing data envelope",
  );
}

export async function getLeaderboardDistribution(
  params?: RankingControllerGetLeaderboardDistributionParams,
): Promise<RankingControllerGetLeaderboardDistributionResult["data"]> {
  const response = await rankingControllerGetLeaderboardDistribution(params);
  return unwrapEnvelope(
    response,
    "Leaderboard distribution response missing data envelope",
  );
}

export async function getTopMovers(
  params?: RankingControllerGetTopMoversParams,
): Promise<RankingControllerGetTopMoversResult["data"]> {
  const response = await rankingControllerGetTopMovers(params);
  return unwrapEnvelope(response, "Top movers response missing data envelope");
}

export async function getRecentWinners(): Promise<
  RankingControllerGetRecentWinnersResult["data"] | null
> {
  const response = await rankingControllerGetRecentWinners();
  return response.data ?? null;
}

export async function getUserRank(
  userId: string,
): Promise<RankingControllerGetUserRankResult["data"] | null> {
  const response = await rankingControllerGetUserRank(userId);
  return response.data ?? null;
}

export async function getUserRankingHistory(
  userId: string,
  params?: RankingControllerGetUserRankingHistoryParams,
): Promise<RankingControllerGetUserRankingHistoryResult["data"] | null> {
  const response = await rankingControllerGetUserRankingHistory(userId, params);
  return response.data ?? null;
}

export async function getFriendLeaderboard(
  period: LeaderboardPeriod,
  limit: number,
): Promise<FriendLeaderboardDto | null> {
  const response = await socialControllerGetFriendLeaderboard({
    period,
    limit,
  });
  const wire = response as unknown as { data?: FriendLeaderboardDto };
  return wire.data ?? null;
}
