"use client";

import { useCallback } from "react";

import { useSocket } from "@/lib/realtime/useSocket";
import { NOTIFICATIONS_NAMESPACE } from "@/lib/realtime";
import { mutateCarefully } from "@/lib/api/mutate-carefully";
import { addSocialRealtimeBreadcrumb } from "@/features/social/lib/social-telemetry";
import { postRelationshipInvalidation } from "@/lib/realtime/cross-tab-invalidation";

import { useSocialRealtimeEvent } from "@/features/social/realtime";
import { SOCIAL_CACHE_KEYS } from "@/features/social/types/relationship";
import type { FollowReceivedPayload } from "@/features/social/realtime";

export function useFollowInvalidation(): void {
  const realtimeEnabled = true;

  const { socket } = useSocket(NOTIFICATIONS_NAMESPACE, {
    autoConnect: realtimeEnabled,
    enabled: realtimeEnabled,
  });

  const handleReceived = useCallback((payload: FollowReceivedPayload) => {
    const targetUserId = payload.targetUserId;
    const actorUserId = payload.followerUserId;

    const keys = [
      ...SOCIAL_CACHE_KEYS.makeFollowersKey(targetUserId),
      ...SOCIAL_CACHE_KEYS.makeFollowingKey(actorUserId),
      ...SOCIAL_CACHE_KEYS.makeSocialCountsKey(targetUserId),
    ];

    mutateCarefully(SOCIAL_CACHE_KEYS.makeFollowersKey(targetUserId));
    mutateCarefully(SOCIAL_CACHE_KEYS.makeFollowingKey(actorUserId));
    mutateCarefully(SOCIAL_CACHE_KEYS.makeSocialCountsKey(targetUserId));

    postRelationshipInvalidation(targetUserId);

    addSocialRealtimeBreadcrumb({
      eventType: "follow.received",
      actorUserId,
      targetUserId,
      correlationId: payload.correlationId,
      invalidationKeys: keys,
      reason: "follow-received-invalidated",
    });
  }, []);

  useSocialRealtimeEvent<FollowReceivedPayload>(
    realtimeEnabled ? socket : null,
    "follow.received",
    handleReceived,
    { enabled: realtimeEnabled },
  );
}
