"use client";

import { useCallback } from "react";

import { useSocket } from "@/lib/realtime/useSocket";
import { NOTIFICATIONS_NAMESPACE } from "@/lib/realtime";
import { mutateCarefully } from "@/lib/api/mutate-carefully";
import { addSocialRealtimeBreadcrumb } from "@/features/social/lib/social-telemetry";
import { postRelationshipInvalidation } from "@/lib/realtime/cross-tab-invalidation";

import { useSocialRealtimeEvent } from "@/features/social/realtime";
import { SOCIAL_CACHE_KEYS } from "@/features/social/types/relationship";
import type { RelationshipChangedPayload } from "@/features/social/realtime";

export function useRelationshipInvalidation(targetUserId: string): void {
  const realtimeEnabled = true;

  const { socket } = useSocket(NOTIFICATIONS_NAMESPACE, {
    autoConnect: realtimeEnabled,
    enabled: realtimeEnabled,
  });

  const handleAccepted = useCallback(
    (payload: RelationshipChangedPayload) => {
      const invalidationKeys = [
        ...SOCIAL_CACHE_KEYS.makeRelationshipKey(targetUserId),
        ...SOCIAL_CACHE_KEYS.makeSocialCountsKey(targetUserId),
      ];

      mutateCarefully(SOCIAL_CACHE_KEYS.makeRelationshipKey(targetUserId));

      mutateCarefully(SOCIAL_CACHE_KEYS.makeSocialCountsKey(targetUserId));

      postRelationshipInvalidation(targetUserId);

      addSocialRealtimeBreadcrumb({
        eventType: "relationship.changed",
        actorUserId: payload.actorUserId,
        targetUserId: payload.targetUserId,
        correlationId: payload.correlationId,
        invalidationKeys,
        reason: "relationship-invalidated",
      });
    },
    [targetUserId],
  );

  useSocialRealtimeEvent<RelationshipChangedPayload>(
    realtimeEnabled ? socket : null,
    "relationship.changed",
    handleAccepted,
    { enabled: realtimeEnabled },
  );
}
