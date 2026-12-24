import { ApiError } from "@/lib/api";
import {
  socialControllerGetBlockedUsers,
  socialControllerGetFriendLeaderboard,
  socialControllerGetFriendsOfUser,
  socialControllerGetPendingRequests,
  socialControllerGetRelationshipStatus,
  socialControllerGetSentRequests,
} from "@/lib/api/generated/hooks/social/social";

import { addSocialServiceBreadcrumb } from "@/features/social/lib/social-telemetry";

function requireEnvelope<T>(wire: T | null | undefined, message: string): T {
  if (wire === null || wire === undefined) {
    throw ApiError.fromInput({
      status: 500,
      code: "GLOBAL_INTERNAL_ERROR",
      message,
    });
  }
  return wire;
}

export async function getRelationshipStatus(
  userId: string,
): Promise<Awaited<ReturnType<typeof socialControllerGetRelationshipStatus>>> {
  addSocialServiceBreadcrumb({
    route: "social.getRelationshipStatus",
    targetUserId: userId,
  });
  const wire = await socialControllerGetRelationshipStatus(userId);
  return requireEnvelope(
    wire,
    "Get relationship status response missing envelope",
  );
}

export async function getFriendsOfUser(
  userId: string,
  params: { limit: number; cursor: string | null },
): Promise<Awaited<ReturnType<typeof socialControllerGetFriendsOfUser>>> {
  addSocialServiceBreadcrumb({
    route: "social.getFriendsOfUser",
    targetUserId: userId,
  });
  const wire = await socialControllerGetFriendsOfUser(userId, {
    limit: params.limit,
    cursor: params.cursor ?? "",
  });
  return requireEnvelope(wire, "Get friends of user response missing envelope");
}

export async function getBlockedUsers(): Promise<
  Awaited<ReturnType<typeof socialControllerGetBlockedUsers>>
> {
  addSocialServiceBreadcrumb({
    route: "social.getBlockedUsers",
  });
  const wire = await socialControllerGetBlockedUsers();
  return requireEnvelope(wire, "Get blocked users response missing envelope");
}

export async function getPendingRequests(): Promise<
  Awaited<ReturnType<typeof socialControllerGetPendingRequests>>
> {
  addSocialServiceBreadcrumb({
    route: "social.getPendingRequests",
  });
  const wire = await socialControllerGetPendingRequests();
  return requireEnvelope(
    wire,
    "Get pending requests response missing envelope",
  );
}

export async function getSentRequests(): Promise<
  Awaited<ReturnType<typeof socialControllerGetSentRequests>>
> {
  addSocialServiceBreadcrumb({
    route: "social.getSentRequests",
  });
  const wire = await socialControllerGetSentRequests();
  return requireEnvelope(wire, "Get sent requests response missing envelope");
}

export async function getFriendLeaderboard(params: {
  period: "weekly" | "monthly" | "all_time";
  limit: number;
}): Promise<Awaited<ReturnType<typeof socialControllerGetFriendLeaderboard>>> {
  addSocialServiceBreadcrumb({
    route: "social.getFriendLeaderboard",
  });
  const wire = await socialControllerGetFriendLeaderboard({
    period: params.period,
    limit: params.limit,
  });
  return requireEnvelope(
    wire,
    "Get friend leaderboard response missing envelope",
  );
}
