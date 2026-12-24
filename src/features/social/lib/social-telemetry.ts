import { addBreadcrumb } from "@/lib/observability/telemetry";

import type { SocialListKind } from "@/features/social/components/SocialListKind";
import type { FriendLeaderboardPeriod } from "@/features/social/types/analytics";

export type MutualSurface = "mutuals-friends" | "mutuals-followers";

export const SOCIAL_6_7_ROUTES = {
  blockUser: "social.blockUser",
  unblockUser: "social.unblockUser",
} as const;

export const SOCIAL_6_8_ROUTES = {
  sendFriendRequest: "social.sendFriendRequest",
  respondFriendRequest: "social.respondFriendRequest",
  cancelFriendRequest: "social.cancelFriendRequest",
  removeFriend: "social.removeFriend",
} as const;

interface HttpMeta { status?: number; durationMs?: number; code?: string; total?: number }
interface MutationData extends HttpMeta { route: string; method: "POST" | "DELETE"; durationMs: number; targetUserId: string }

const SENSITIVE = ["friendshipId", "followId", "token", "authorization", "cookie"];
const isSafe = (v: string): boolean => !SENSITIVE.some((s) => v.includes(s));
const cleanStr = (v: unknown): string | undefined => (typeof v === "string" && isSafe(v) ? v : undefined);
const cleanArr = (vs: string[]): string[] | undefined => {
  const kept = vs.filter(isSafe);
  return kept.length > 0 ? kept : undefined;
};
const emit = (category: string, data: object): void =>
  addBreadcrumb({ category, data: { ...data, epic: "1.0.0" } });

export const addSocialServiceBreadcrumb = (
  data: HttpMeta & { route: string; targetUserId?: string },
): void => emit("social:6.1", data);

export const addSocialListBreadcrumb = (
  data: HttpMeta & { kind: SocialListKind; targetUserId: string; offset: number; limit: number },
): void => emit("social:6.2", data);

export const addSocialLeaderboardBreadcrumb = (
  data: HttpMeta & { offset: number; limit: number; period?: FriendLeaderboardPeriod },
): void =>
  emit("social:6.3", { ...data, route: "social.getFriendLeaderboard", period: data.period ?? "weekly" });

export const addSocialMutualBreadcrumb = (
  data: HttpMeta & { route: "social.getMutualFriends" | "social.getMutualFollowers"; targetUserId: string; surface: MutualSurface },
): void => emit("social:6.4", data);

export const addBlockMutationBreadcrumb = (data: MutationData): void => emit("social:6.7", data);

export const addFriendRequestMutationBreadcrumb = (data: MutationData): void => emit("social:6.8", data);

export function addSocialRealtimeBreadcrumb(data: {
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
}): void {
  addBreadcrumb({
    category: "social:realtime",
    data: {
      ...data,
      version: data.version ?? "1.0.0",
      actorUserId: cleanStr(data.actorUserId),
      targetUserId: cleanStr(data.targetUserId),
      correlationId: cleanStr(data.correlationId),
      reason: cleanStr(data.reason),
    },
  });
}

export function addReconnectReconciliationBreadcrumb(data: {
  activeUserIds: string[];
  invalidationKeys: string[];
  durationMs: number;
  version?: string;
}): void {
  addBreadcrumb({
    category: "social:realtime:reconnect-reconciliation",
    data: {
      activeUserIds: cleanArr(data.activeUserIds),
      invalidationKeys: cleanArr(data.invalidationKeys),
      durationMs: data.durationMs,
      version: data.version ?? "1.0.0",
    },
  });
}
