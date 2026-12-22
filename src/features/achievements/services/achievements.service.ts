import { getAchievements, unwrapEnvelope } from "@/lib/api";
import { addTelemetryBreadcrumb } from "@/lib/observability/telemetry";

import type {
  GetBadgeDetailsResult,
  GetPublicAchievementProfileResult,
  ListBadgeCatalogResult,
  ListMyBadgesResult,
  ReevaluateUserBadgesResult,
} from "@/lib/api/generated/achievements/achievements";
import type {
  AchievementHistoryItemResponseDto,
  AdminAchievementHistoryItemDto,
  GetMyAchievementHistoryParams,
  GetUserAchievementHistoryParams,
  ListBadgeCatalogParams,
  ListMyBadgesParams,
  OffsetPagination,
} from "@/lib/api/generated/schemas";

const BREADCRUMB_OPTIONS = { categoryPrefix: "achievements.service" } as const;

export interface MyAchievementHistoryPageResponse {
  items: AchievementHistoryItemResponseDto[];
  pagination?: OffsetPagination;
}

export interface UserAchievementHistoryPageResponse {
  items: AdminAchievementHistoryItemDto[];
  pagination?: OffsetPagination;
}

export async function listBadges(
  params?: ListBadgeCatalogParams,
): Promise<ListBadgeCatalogResult["data"]> {
  addTelemetryBreadcrumb("api-call", "achievements.listBadges", {}, BREADCRUMB_OPTIONS);
  const response = await getAchievements().listBadgeCatalog(params);
  return unwrapEnvelope(
    response,
    "Badge catalog response missing data envelope",
  );
}

export async function getBadgeByCode(
  badgeId: string,
): Promise<GetBadgeDetailsResult["data"]> {
  addTelemetryBreadcrumb(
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
  addTelemetryBreadcrumb("api-call", "achievements.getMyBadges", {}, BREADCRUMB_OPTIONS);
  const response = await getAchievements().listMyBadges(params);
  return unwrapEnvelope(response, "My badges response missing data envelope");
}

export async function getMyAchievementHistory(
  params?: GetMyAchievementHistoryParams,
): Promise<MyAchievementHistoryPageResponse> {
  addTelemetryBreadcrumb(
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

export async function getUserBadges(
  userId: string,
): Promise<GetPublicAchievementProfileResult["data"]> {
  addTelemetryBreadcrumb(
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
): Promise<UserAchievementHistoryPageResponse> {
  addTelemetryBreadcrumb(
    "api-call",
    "achievements.getUserAchievementHistory",
    { userId },
    BREADCRUMB_OPTIONS,
  );
  const response = await getAchievements().getUserAchievementHistory(
    userId,
    params,
  );
  const items = unwrapEnvelope(
    response,
    "User achievement history response missing data envelope",
  );
  return {
    items: items ?? [],
    pagination: response.meta?.pagination,
  };
}

export async function revokeUserBadge(userId: string, badgeId: string) {
  addTelemetryBreadcrumb(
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
  addTelemetryBreadcrumb(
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
