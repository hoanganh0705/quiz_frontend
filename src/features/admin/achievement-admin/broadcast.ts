import {
  __resetBroadcastAvailabilityForTest,
  createTypedEventChannel,
} from "@/lib/broadcast";

import { invalidateAchievementAdmin } from "./cache-keys";

export const ACHIEVEMENT_ADMIN_CHANNEL_NAME = "admin-achievement" as const;

export type AchievementAdminEventType =
  "admin:achievement-admin.invalidate";
export type AchievementAdminMutation = "reevaluate" | "revoke";

const VALID_MUTATIONS = new Set<AchievementAdminMutation>([
  "reevaluate",
  "revoke",
]);

export interface AchievementAdminEvent {
  type: AchievementAdminEventType;
  tabId: string;
  timestamp: number;
  action: AchievementAdminMutation;
  userId: string;
  badgeId?: string;
  requestId: string;
}

export type BaseAchievementAdminEvent = AchievementAdminEvent;
export type AchievementAdminInvalidatedEvent = AchievementAdminEvent;

const channel = createTypedEventChannel<
  AchievementAdminEventType,
  AchievementAdminEvent
>(
  ACHIEVEMENT_ADMIN_CHANNEL_NAME,
  "admin:achievement-admin.invalidate",
  (d) =>
    typeof d.action === "string" &&
    VALID_MUTATIONS.has(d.action as AchievementAdminMutation) &&
    typeof d.userId === "string" &&
    d.userId.length > 0,
);

export const closeAchievementAdminChannel = () => channel.closeChannel();
export const resetAchievementAdminBroadcastChannelAvailability = () =>
  __resetBroadcastAvailabilityForTest();
export const subscribeAchievementAdminInvalidate = (
  handler: (event: AchievementAdminEvent) => void,
) => channel.subscribe(handler);

export function broadcastAchievementAdminMutation(payload: {
  action: AchievementAdminMutation;
  userId: string;
  badgeId?: string;
  requestId: string;
}): void {
  if (!payload.userId) return;
  channel.publish({
    type: "admin:achievement-admin.invalidate",
    ...payload,
  });
}

export function handleAchievementAdminInvalidation(
  event: AchievementAdminEvent,
): void {
  void invalidateAchievementAdmin(event.userId);
}
