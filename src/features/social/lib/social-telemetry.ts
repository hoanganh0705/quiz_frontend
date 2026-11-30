import { addBreadcrumb } from "@/lib/observability/telemetry";

import type { SocialListKind } from "@/features/social/components/SocialListKind";
import type {
  AnalyticsKind,
  FriendLeaderboardPeriod,
} from "@/features/social/types/analytics";

export const EPIC_6_1_BREADCRUMB_CATEGORY = "social:6.1" as const;
export const EPIC_6_2_BREADCRUMB_CATEGORY = "social:6.2" as const;
export const EPIC_6_3_BREADCRUMB_CATEGORY = "social:6.3" as const;
export const EPIC_6_4_BREADCRUMB_CATEGORY = "social:6.4" as const;
export const EPIC_6_6_BREADCRUMB_CATEGORY = "social:6.6" as const;
export const EPIC_6_7_BREADCRUMB_CATEGORY = "social:6.7" as const;
export const EPIC_6_8_BREADCRUMB_CATEGORY = "social:6.8" as const;
export const EPIC_6_9_BREADCRUMB_CATEGORY = "social:6.9" as const;
export const SOCIAL_REALTIME_BREADCRUMB_CATEGORY = "social:realtime" as const;
export const SOCIAL_RECONNECT_CATEGORY =
  "social:realtime:reconnect-reconciliation" as const;

export const SOCIAL_EPIC_6_1_VERSION = "1.0.0" as const;
export const SOCIAL_EPIC_6_2_VERSION = "1.0.0" as const;
export const SOCIAL_EPIC_6_3_VERSION = "1.0.0" as const;
export const SOCIAL_EPIC_6_4_VERSION = "1.0.0" as const;
export const SOCIAL_EPIC_6_6_VERSION = "1.0.0" as const;
export const SOCIAL_EPIC_6_7_VERSION = "1.0.0" as const;
export const SOCIAL_EPIC_6_8_VERSION = "1.0.0" as const;
export const SOCIAL_EPIC_6_9_VERSION = "6.9.0" as const;
export const SOCIAL_REALTIME_VERSION = "1.0.0" as const;

export const SOCIAL_ANALYTICS_ROUTES = {
  getUserSocialStats: "social.getUserSocialStats",
  getMySocialAnalytics: "social.getMySocialAnalytics",
  getFriendLeaderboard: "social.getFriendLeaderboard",
} as const;

export type SocialAnalyticsRoute =
  (typeof SOCIAL_ANALYTICS_ROUTES)[keyof typeof SOCIAL_ANALYTICS_ROUTES];

export const SOCIAL_6_4_ROUTES = {
  getMutualFriends: "social.getMutualFriends",
  getMutualFollowers: "social.getMutualFollowers",
  getUserActivity: "social.getUserActivity",
} as const;

export type Social64Route =
  (typeof SOCIAL_6_4_ROUTES)[keyof typeof SOCIAL_6_4_ROUTES];

export type MutualSurface = "mutuals-friends" | "mutuals-followers";

export const SOCIAL_6_6_ROUTES = {
  followUser: "social.followUser",
  unfollowUser: "social.unfollowUser",
} as const;

export type Social66Route =
  (typeof SOCIAL_6_6_ROUTES)[keyof typeof SOCIAL_6_6_ROUTES];

export const SOCIAL_6_7_ROUTES = {
  blockUser: "social.blockUser",
  unblockUser: "social.unblockUser",
} as const;

export type Social67Route =
  (typeof SOCIAL_6_7_ROUTES)[keyof typeof SOCIAL_6_7_ROUTES];

export const SOCIAL_6_8_ROUTES = {
  sendFriendRequest: "social.sendFriendRequest",
  respondFriendRequest: "social.respondFriendRequest",
  cancelFriendRequest: "social.cancelFriendRequest",
  removeFriend: "social.removeFriend",
} as const;

export type Social68Route =
  (typeof SOCIAL_6_8_ROUTES)[keyof typeof SOCIAL_6_8_ROUTES];

export const SOCIAL_6_9_ROUTES = {
  getFeed: "social.getFeed",
} as const;

export type Social69Route =
  (typeof SOCIAL_6_9_ROUTES)[keyof typeof SOCIAL_6_9_ROUTES];

export interface SocialServiceBreadcrumbData {
  route: string;
  status?: number;
  durationMs?: number;
  code?: string;
  targetUserId?: string;
}

export interface FeedBreadcrumbData {
  route: string;
  reason?: "service" | "unknown_discriminator" | "rate_limit";
  discriminator?: string;
  status?: number;
  durationMs?: number;
  code?: string;
  epicVersion?: string;
}

export interface SocialFeedBreadcrumbData {
  route: typeof SOCIAL_6_9_ROUTES.getFeed;
  status?: number;
  durationMs?: number;
  code?: string;
  viewerUserId?: string;
  hasMore?: boolean;
  total?: number;
  reason?: string;
  discriminator?: string;
}

export interface SocialListBreadcrumbData {
  kind: SocialListKind;
  targetUserId: string;
  offset: number;
  limit: number;
  total?: number;
  status?: number;
  durationMs?: number;
  code?: string;
}

export interface SocialAnalyticsBreadcrumbData {
  route: SocialAnalyticsRoute;
  kind: AnalyticsKind;
  targetUserId?: string;
  period?: "week" | "month" | "all";
  offset?: number;
  limit?: number;
  total?: number;
  status?: number;
  durationMs?: number;
  code?: string;
}

export interface SocialLeaderboardBreadcrumbData {
  offset: number;
  limit: number;
  total?: number;
  period?: FriendLeaderboardPeriod;
  status?: number;
  durationMs?: number;
  code?: string;
}

export interface SocialMutualBreadcrumbData {
  route:
    | typeof SOCIAL_6_4_ROUTES.getMutualFriends
    | typeof SOCIAL_6_4_ROUTES.getMutualFollowers;
  targetUserId: string;
  surface: MutualSurface;
  total?: number;
  status?: number;
  durationMs?: number;
  code?: string;
}

export interface SocialActivityBreadcrumbData {
  route: typeof SOCIAL_6_4_ROUTES.getUserActivity;
  targetUserId: string;
  surface: "user-activity";
  rateLimited?: boolean;
  cooldownSeconds?: number;
  total?: number;
  status?: number;
  durationMs?: number;
  code?: string;
  reason?: string;
  discriminator?: string;
}

export interface SocialMutationRouteBreadcrumbData<TRoute extends string> {
  route: TRoute;
  method: "POST" | "DELETE";
  status?: number;
  durationMs: number;
  code?: string;
  targetUserId: string;
}

export type FollowMutationBreadcrumbData =
  SocialMutationRouteBreadcrumbData<Social66Route>;
export type BlockMutationBreadcrumbData =
  SocialMutationRouteBreadcrumbData<Social67Route>;
export type FriendRequestMutationBreadcrumbData =
  SocialMutationRouteBreadcrumbData<Social68Route>;

export interface SocialRealtimeBreadcrumbData {
  eventType: string;
  actorUserId?: string;
  targetUserId?: string;
  correlationId?: string;
  deduplicated?: boolean;
  sequenceGuard?: "allow" | "drop";
  invalidationKeys?: string[];
  activeUserIds?: string[];
  durationMs?: number;
  reason?: string;
  version?: string;
}

export interface ReconnectReconciliationBreadcrumbData {
  activeUserIds: string[];
  invalidationKeys: string[];
  durationMs: number;
  version?: string;
}

function sanitiseString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (value === "friendshipId" || value === "followId") return undefined;
  if (value.includes("friendshipId=") || value.includes("followId=")) {
    return undefined;
  }
  if (
    value.includes("token") ||
    value.includes("authorization") ||
    value.includes("cookie")
  ) {
    return undefined;
  }
  return value;
}

function sanitiseArray(values: string[]): string[] | undefined {
  const filtered = values.filter((v) => {
    if (v === "friendshipId" || v === "followId") return false;
    if (v.includes("friendshipId") || v.includes("followId")) return false;
    if (
      v.includes("token") ||
      v.includes("authorization") ||
      v.includes("cookie")
    ) {
      return false;
    }
    return true;
  });

  return filtered.length > 0 ? filtered : undefined;
}

export function addSocialServiceBreadcrumb(
  data: SocialServiceBreadcrumbData,
): void {
  addBreadcrumb({
    category: EPIC_6_1_BREADCRUMB_CATEGORY,
    data: { ...data, epic: SOCIAL_EPIC_6_1_VERSION },
  });
}

export function addFeedBreadcrumb(data: FeedBreadcrumbData): void {
  const { epicVersion, ...rest } = data;
  addBreadcrumb({
    category: EPIC_6_9_BREADCRUMB_CATEGORY,
    data: { ...rest, epic: epicVersion ?? SOCIAL_EPIC_6_9_VERSION },
  });
}

export function addSocialFeedBreadcrumb(data: SocialFeedBreadcrumbData): void {
  const { hasMore, ...rest } = data;
  addBreadcrumb({
    category: EPIC_6_9_BREADCRUMB_CATEGORY,
    data: {
      ...rest,
      hasMore: hasMore !== undefined ? (hasMore ? 1 : 0) : undefined,
      epic: SOCIAL_EPIC_6_9_VERSION,
    },
  });
}

export function addSocialListBreadcrumb(data: SocialListBreadcrumbData): void {
  addBreadcrumb({
    category: EPIC_6_2_BREADCRUMB_CATEGORY,
    data: { ...data, epic: SOCIAL_EPIC_6_2_VERSION },
  });
}

export function addSocialAnalyticsBreadcrumb(
  data: SocialAnalyticsBreadcrumbData,
): void {
  addBreadcrumb({
    category: EPIC_6_3_BREADCRUMB_CATEGORY,
    data: { ...data, epic: SOCIAL_EPIC_6_3_VERSION },
  });
}

export function addSocialLeaderboardBreadcrumb(
  data: SocialLeaderboardBreadcrumbData,
): void {
  addBreadcrumb({
    category: EPIC_6_3_BREADCRUMB_CATEGORY,
    data: {
      ...data,
      route: SOCIAL_ANALYTICS_ROUTES.getFriendLeaderboard,
      period: data.period ?? "weekly",
      epic: SOCIAL_EPIC_6_3_VERSION,
    },
  });
}

export function addSocialMutualBreadcrumb(
  data: SocialMutualBreadcrumbData,
): void {
  addBreadcrumb({
    category: EPIC_6_4_BREADCRUMB_CATEGORY,
    data: { ...data, epic: SOCIAL_EPIC_6_4_VERSION },
  });
}

export function addSocialActivityBreadcrumb(
  data: SocialActivityBreadcrumbData,
): void {
  const { rateLimited, ...rest } = data;
  addBreadcrumb({
    category: EPIC_6_4_BREADCRUMB_CATEGORY,
    data: {
      ...rest,
      rateLimited: rateLimited !== undefined ? (rateLimited ? 1 : 0) : undefined,
      epic: SOCIAL_EPIC_6_4_VERSION,
    },
  });
}

export function addFollowMutationBreadcrumb(
  data: FollowMutationBreadcrumbData,
): void {
  addBreadcrumb({
    category: EPIC_6_6_BREADCRUMB_CATEGORY,
    data: { ...data, epic: SOCIAL_EPIC_6_6_VERSION },
  });
}

export function addBlockMutationBreadcrumb(
  data: BlockMutationBreadcrumbData,
): void {
  addBreadcrumb({
    category: EPIC_6_7_BREADCRUMB_CATEGORY,
    data: { ...data, epic: SOCIAL_EPIC_6_7_VERSION },
  });
}

export function addFriendRequestMutationBreadcrumb(
  data: FriendRequestMutationBreadcrumbData,
): void {
  addBreadcrumb({
    category: EPIC_6_8_BREADCRUMB_CATEGORY,
    data: { ...data, epic: SOCIAL_EPIC_6_8_VERSION },
  });
}

export function addSocialRealtimeBreadcrumb(
  data: SocialRealtimeBreadcrumbData,
): void {
  addBreadcrumb({
    category: SOCIAL_REALTIME_BREADCRUMB_CATEGORY,
    data: {
      eventType: data.eventType,
      version: data.version ?? SOCIAL_REALTIME_VERSION,
      actorUserId: sanitiseString(data.actorUserId),
      targetUserId: sanitiseString(data.targetUserId),
      correlationId: sanitiseString(data.correlationId),
      deduplicated: data.deduplicated,
      sequenceGuard: data.sequenceGuard,
      invalidationKeys: data.invalidationKeys,
      activeUserIds: data.activeUserIds,
      durationMs: data.durationMs,
      reason: sanitiseString(data.reason),
    },
  });
}

export function addReconnectReconciliationBreadcrumb(
  data: ReconnectReconciliationBreadcrumbData,
): void {
  addBreadcrumb({
    category: SOCIAL_RECONNECT_CATEGORY,
    data: {
      activeUserIds: sanitiseArray(data.activeUserIds),
      invalidationKeys: sanitiseArray(data.invalidationKeys),
      durationMs: data.durationMs,
      version: data.version ?? SOCIAL_REALTIME_VERSION,
    },
  });
}
