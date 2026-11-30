import { getLeaderboards, getSocial, unwrapEnvelope } from "@/lib/api";

import type {
  RankingControllerGetGlobalLeaderboardResult,
  RankingControllerGetLeaderboardDistributionResult,
  RankingControllerGetMyPercentileResult,
  RankingControllerGetMyRankingHistoryResult,
  RankingControllerGetMyRankingMilestonesResult,
  RankingControllerGetMyRankMovementResult,
  RankingControllerGetMyRankResult,
  RankingControllerGetNearbyRanksResult,
  RankingControllerGetRecentWinnersResult,
  RankingControllerGetTopMoversResult,
  RankingControllerGetUserRankingHistoryResult,
  RankingControllerGetUserRankResult,
} from "@/lib/api/generated/leaderboards/leaderboards";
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

export type { RankingControllerGetGlobalLeaderboardResult };

export type LeaderboardPeriod = RankingControllerGetGlobalLeaderboardPeriod;

export interface GetLeaderboardWithPaginationParams {
  limit: number;
  offset: number;
}

export async function getLeaderboardWithPagination(
  period: LeaderboardPeriod,
  params: GetLeaderboardWithPaginationParams,
): Promise<RankingControllerGetGlobalLeaderboardResult["data"]> {
  const response = await getLeaderboards().rankingControllerGetGlobalLeaderboard({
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
  const response = await getLeaderboards().rankingControllerGetMyRank();
  return unwrapEnvelope(response, "My rank response missing data envelope");
}

export async function getMyPercentile(
  params?: RankingControllerGetMyPercentileParams,
): Promise<RankingControllerGetMyPercentileResult["data"]> {
  const response =
    await getLeaderboards().rankingControllerGetMyPercentile(params);
  return response.data ?? undefined;
}

export async function getMyRankMovement(
  params?: RankingControllerGetMyRankMovementParams,
): Promise<RankingControllerGetMyRankMovementResult["data"]> {
  const response =
    await getLeaderboards().rankingControllerGetMyRankMovement(params);
  return response.data ?? undefined;
}

export async function getMyRankingHistory(
  params?: RankingControllerGetMyRankingHistoryParams,
): Promise<RankingControllerGetMyRankingHistoryResult["data"]> {
  const response =
    await getLeaderboards().rankingControllerGetMyRankingHistory(params);
  return unwrapEnvelope(
    response,
    "Ranking history response missing data envelope",
  );
}

export async function getMyRankingMilestones(): Promise<
  RankingControllerGetMyRankingMilestonesResult["data"]
> {
  const response =
    await getLeaderboards().rankingControllerGetMyRankingMilestones();
  return unwrapEnvelope(
    response,
    "Ranking milestones response missing data envelope",
  );
}

export async function getNearbyRanks(
  params?: RankingControllerGetNearbyRanksParams,
): Promise<RankingControllerGetNearbyRanksResult["data"]> {
  const response =
    await getLeaderboards().rankingControllerGetNearbyRanks(params);
  return unwrapEnvelope(
    response,
    "Nearby ranks response missing data envelope",
  );
}

export async function getLeaderboardDistribution(
  params?: RankingControllerGetLeaderboardDistributionParams,
): Promise<RankingControllerGetLeaderboardDistributionResult["data"]> {
  const response =
    await getLeaderboards().rankingControllerGetLeaderboardDistribution(params);
  return unwrapEnvelope(
    response,
    "Leaderboard distribution response missing data envelope",
  );
}

export async function getTopMovers(
  params?: RankingControllerGetTopMoversParams,
): Promise<RankingControllerGetTopMoversResult["data"]> {
  const response =
    await getLeaderboards().rankingControllerGetTopMovers(params);
  return unwrapEnvelope(response, "Top movers response missing data envelope");
}

export async function getRecentWinners(): Promise<
  RankingControllerGetRecentWinnersResult["data"] | null
> {
  const response = await getLeaderboards().rankingControllerGetRecentWinners();
  return response.data ?? null;
}

export async function getUserRank(
  userId: string,
): Promise<RankingControllerGetUserRankResult["data"] | null> {
  const response = await getLeaderboards().rankingControllerGetUserRank(userId);
  return response.data ?? null;
}

export async function getUserRankingHistory(
  userId: string,
  params?: RankingControllerGetUserRankingHistoryParams,
): Promise<RankingControllerGetUserRankingHistoryResult["data"] | null> {
  const response =
    await getLeaderboards().rankingControllerGetUserRankingHistory(
      userId,
      params,
    );
  return response.data ?? null;
}

export async function getFriendLeaderboard(
  period: LeaderboardPeriod,
  limit: number,
): Promise<FriendLeaderboardDto | null> {
  const response = await getSocial().socialControllerGetFriendLeaderboard({
    period,
    limit,
  });
  const wire = response as unknown as { data?: FriendLeaderboardDto };
  return wire.data ?? null;
}
