import { createBroadcastChannel } from "@/lib/broadcast";
import { getCurrentTabId } from "@/lib/broadcast/tab-id";

export const CROSS_TAB_INVALIDATION_CHANNEL = "realtime/invalidation" as const;

export type RealtimeInvalidationSource =
  | "notification"
  | "instance"
  | "tournament"
  | "achievement"
  | "relationship"
  | "friend-request"
  | "coin"
  | "payment";

interface RealtimeInvalidationBase {
  tabId: string;
  timestamp: number;
}

export interface NotificationInvalidationEvent extends RealtimeInvalidationBase {
  type: "notification";
  notificationId?: string;
}

export interface InstanceInvalidationEvent extends RealtimeInvalidationBase {
  type: "instance";
  instanceId: string;
}

export interface TournamentInvalidationEvent extends RealtimeInvalidationBase {
  type: "tournament";
  tournamentId: string;
}

export interface AchievementInvalidationEvent extends RealtimeInvalidationBase {
  type: "achievement";
  badgeId?: string;
}

export interface RelationshipInvalidationEvent extends RealtimeInvalidationBase {
  type: "relationship";
  targetUserId: string;
}

export interface FriendRequestInvalidationEvent extends RealtimeInvalidationBase {
  type: "friend-request";
  decision?: "accept" | "decline" | "cancel";
  requesterUserId?: string;
  recipientUserId?: string;
}

export interface CoinInvalidationEvent extends RealtimeInvalidationBase {
  type: "coin";
}

export interface PaymentInvalidationEvent extends RealtimeInvalidationBase {
  type: "payment";
  orderId?: string;
}

export type RealtimeInvalidationPayload =
  | NotificationInvalidationEvent
  | InstanceInvalidationEvent
  | TournamentInvalidationEvent
  | AchievementInvalidationEvent
  | RelationshipInvalidationEvent
  | FriendRequestInvalidationEvent
  | CoinInvalidationEvent
  | PaymentInvalidationEvent;

export type RealtimeInvalidationEnvelope = {
  [K in RealtimeInvalidationPayload as K["type"]]: K;
};

export type RealtimeInvalidationInput = {
  [K in RealtimeInvalidationSource]: Omit<
    Extract<RealtimeInvalidationPayload, { type: K }>,
    "tabId" | "timestamp"
  >;
}[RealtimeInvalidationSource];

const VALID_SOURCES = new Set<string>([
  "notification",
  "instance",
  "tournament",
  "achievement",
  "relationship",
  "friend-request",
  "coin",
  "payment",
]);

function validateRealtimeInvalidation(
  data: unknown,
): RealtimeInvalidationPayload | null {
  if (typeof data !== "object" || data === null) return null;
  const candidate = data as Partial<RealtimeInvalidationPayload>;
  if (typeof candidate.type !== "string" || !VALID_SOURCES.has(candidate.type)) {
    return null;
  }
  if (typeof candidate.tabId !== "string" || candidate.tabId.length === 0) {
    return null;
  }
  if (typeof candidate.timestamp !== "number") {
    return null;
  }
  return candidate as RealtimeInvalidationPayload;
}

const realtimeInvalidationChannel =
  createBroadcastChannel<RealtimeInvalidationPayload>(
    CROSS_TAB_INVALIDATION_CHANNEL,
    {
      validate: validateRealtimeInvalidation,
      timestampField: "timestamp",
      getCurrentTabId: () => getCurrentTabId(),
    },
  );

export function emitRealtimeCrossTabInvalidation(
  payload: RealtimeInvalidationInput,
): void {
  realtimeInvalidationChannel.publish(payload);
}

export const emitRealtimeInvalidation = emitRealtimeCrossTabInvalidation;

export function postRelationshipInvalidation(targetUserId: string): void {
  emitRealtimeInvalidation({ type: "relationship", targetUserId });
}

export function postFriendRequestInvalidation(detail?: {
  decision?: "accept" | "decline" | "cancel";
  requesterUserId?: string;
  recipientUserId?: string;
}): void {
  emitRealtimeInvalidation({ type: "friend-request", ...detail });
}

export function subscribeToRealtimeInvalidation(
  handler: (event: RealtimeInvalidationPayload) => void,
): () => void {
  return realtimeInvalidationChannel.subscribe(handler);
}

export function closeRealtimeInvalidationChannel(): void {
  realtimeInvalidationChannel.closeChannel();
}
