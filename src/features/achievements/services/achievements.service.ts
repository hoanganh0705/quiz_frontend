import { unwrapEnvelope } from "@/lib/api";
import {
  getPublicAchievementProfile,
  getUserAchievementHistory as getUserAchievementHistoryApi,
  listBadgeCatalog,
} from "@/lib/api/generated/hooks/achievements/achievements";
import { addTelemetryBreadcrumb } from "@/lib/observability/telemetry";

import type {
  AdminAchievementHistoryItemDto,
  GetUserAchievementHistoryParams,
  ListBadgeCatalogParams,
  OffsetPagination,
} from "@/lib/api/generated/schemas";

type GetPublicAchievementProfileResult = Awaited<
  ReturnType<typeof getPublicAchievementProfile>
>;
type ListBadgeCatalogResult = Awaited<ReturnType<typeof listBadgeCatalog>>;

const BREADCRUMB_OPTIONS = { categoryPrefix: "achievements.service" } as const;

export interface UserAchievementHistoryPageResponse {
  items: AdminAchievementHistoryItemDto[];
  pagination?: OffsetPagination;
}

export async function listBadges(
  params?: ListBadgeCatalogParams,
): Promise<ListBadgeCatalogResult["data"]> {
  addTelemetryBreadcrumb("api-call", "achievements.listBadges", {}, BREADCRUMB_OPTIONS);
  const response = await listBadgeCatalog(params);
  return unwrapEnvelope(
    response,
    "Badge catalog response missing data envelope",
  );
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
  const response = await getPublicAchievementProfile(userId);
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
  const response = await getUserAchievementHistoryApi(userId, params);
  const items = unwrapEnvelope(
    response,
    "User achievement history response missing data envelope",
  );
  return {
    items: items ?? [],
    pagination: response.meta?.pagination,
  };
}
