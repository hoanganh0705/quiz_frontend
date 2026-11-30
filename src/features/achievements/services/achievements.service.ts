import { getAchievements, unwrapEnvelope } from "@/lib/api";

import { addSentryBreadcrumb } from "@/lib/observability/telemetry";

import type {
  GetBadgeDetailsResult,
  GetMyBadgeAnalyticsResult,
  GetMyBadgeProgressResult,
  GetPublicAchievementProfileResult,
  GetUserAchievementHistoryResult,
  ListBadgeCatalogResult,
  ListMyBadgesResult,
  ReevaluateUserBadgesResult,
} from "@/lib/api/generated/achievements/achievements";
import type {
  AchievementHistoryItemResponseDto,
  GetMyAchievementHistoryParams,
  GetUserAchievementHistoryParams,
  ListBadgeCatalogParams,
  ListMyBadgesParams,
  OffsetPaginationMetaDto,
} from "@/lib/api/generated/schemas";

const BREADCRUMB_OPTIONS = { categoryPrefix: "achievements.service" } as const;

export interface MyAchievementHistoryPageResponse {
  items: AchievementHistoryItemResponseDto[];
  pagination?: OffsetPaginationMetaDto;
}

export async function listBadges(
  params?: ListBadgeCatalogParams,
): Promise<ListBadgeCatalogResult["data"]> {
  addSentryBreadcrumb("api-call", "achievements.listBadges", {}, BREADCRUMB_OPTIONS);
  const response = await getAchievements().listBadgeCatalog(params);
  return unwrapEnvelope(
    response,
    "Badge catalog response missing data envelope",
  );
}

export async function getBadgeByCode(
  badgeId: string,
): Promise<GetBadgeDetailsResult["data"]> {
  addSentryBreadcrumb(
    "api-call",
    "achievements.getBadgeDetails",
    { badgeId },
    BREADCRUMB_OPTIONS,
  );
  const data = await getAchievements().getBadgeDetails(badgeId);
  return data.data ?? null;
}

export async function getMyBadges(
  params?: ListMyBadgesParams,
): Promise<ListMyBadgesResult["data"]> {
  addSentryBreadcrumb("api-call", "achievements.getMyBadges", {}, BREADCRUMB_OPTIONS);
  const response = await getAchievements().listMyBadges(params);
  return unwrapEnvelope(response, "My badges response missing data envelope");
}

export async function getMyBadgeProgress(
  badgeId: string,
): Promise<GetMyBadgeProgressResult["data"]> {
  addSentryBreadcrumb(
    "api-call",
    "achievements.getMyBadgeProgress",
    { badgeId },
    BREADCRUMB_OPTIONS,
  );
  const data = await getAchievements().getMyBadgeProgress(badgeId);
  return data.data ?? null;
}

export async function getMyAchievementHistory(
  params?: GetMyAchievementHistoryParams,
): Promise<MyAchievementHistoryPageResponse> {
  addSentryBreadcrumb(
    "api-call",
    "achievements.getMyAchievementHistory",
    {},
    BREADCRUMB_OPTIONS,
  );
  const response = await getAchievements().getMyAchievementHistory(params);
  const items = unwrapEnvelope(
    response,
    "Achievement history response missing data envelope",
  );
  return {
    items: items ?? [],
    pagination: response.meta?.pagination,
  };
}

export async function getMyBadgeAnalytics(): Promise<
  GetMyBadgeAnalyticsResult["data"]
> {
  addSentryBreadcrumb(
    "api-call",
    "achievements.getMyBadgeAnalytics",
    {},
    BREADCRUMB_OPTIONS,
  );
  const response = await getAchievements().getMyBadgeAnalytics();
  return unwrapEnvelope(
    response,
    "Badge analytics response missing data envelope",
  );
}

export async function getUserBadges(
  userId: string,
): Promise<GetPublicAchievementProfileResult["data"]> {
  addSentryBreadcrumb(
    "api-call",
    "achievements.getUserBadges",
    { userId },
    BREADCRUMB_OPTIONS,
  );
  const response = await getAchievements().getPublicAchievementProfile(userId);
  return unwrapEnvelope(response, "User badges response missing data envelope");
}

export async function getUserAchievementHistory(
  userId: string,
  params?: GetUserAchievementHistoryParams,
): Promise<GetUserAchievementHistoryResult["data"]> {
  addSentryBreadcrumb(
    "api-call",
    "achievements.getUserAchievementHistory",
    { userId },
    BREADCRUMB_OPTIONS,
  );
  const response = await getAchievements().getUserAchievementHistory(
    userId,
    params,
  );
  return unwrapEnvelope(
    response,
    "User achievement history response missing data envelope",
  );
}

export async function revokeUserBadge(userId: string, badgeId: string) {
  addSentryBreadcrumb(
    "api-call",
    "achievements.revokeUserBadge",
    { userId, badgeId },
    BREADCRUMB_OPTIONS,
  );
  return getAchievements().revokeUserBadge(userId, badgeId);
}

export async function reevaluateUserBadges(
  userId: string,
): Promise<ReevaluateUserBadgesResult["data"]> {
  addSentryBreadcrumb(
    "api-call",
    "achievements.reevaluateUserBadges",
    { userId },
    BREADCRUMB_OPTIONS,
  );
  const response = await getAchievements().reevaluateUserBadges(userId);
  return unwrapEnvelope(
    response,
    "Reevaluate badges response missing data envelope",
  );
}
