export type {
  BlockedChangedPayload,
  FriendAddedPayload,
  FriendRemovedPayload,
  FriendRequestCancelledPayload,
  FriendRequestReceivedPayload,
  FriendRequestRespondedPayload,
  RelationshipChangedPayload,
  SocialEventKind,
  SocialSocketEventPayload,
} from "./social-event-payloads";

export {
  routeSocialSocketEvent,
  type RawSocketEvent,
  type RoutedSocialEvent,
} from "./social-event-router";

export {
  validateSocialPayload,
  type ValidationResult,
} from "./validate-social-payload";

export {
  EventDeduplicator,
  EventDeduplicatorContext,
  useEventDeduplicator,
  type EventDeduplicatorInterface,
} from "./event-deduplicator";

export {
  EventSequenceGuard,
  EventSequenceGuardContext,
  useEventSequenceGuard,
  type EventSequenceGuardInterface,
  type SequenceGuardDecision,
} from "./event-sequence-guard";

export {
  useSocialRealtimeEvent,
  type SocialRealtimeDispatch,
  type UseSocialRealtimeEventOptions,
} from "./use-social-realtime-event";

export {
  REALTIME_WS_ERROR_CODES,
  REALTIME_WS_ERROR_COPY,
  getRealtimeWsErrorCopy,
  isRealtimeWsErrorCode,
  mapWsErrorToRealtimeCode,
  type RealtimeWsErrorCode,
  type RealtimeWsErrorCopy,
} from "./realtime-ws-error-copy";
