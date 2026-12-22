import type { CursorPage } from "@/lib/api/use-cursor-paginated.types";

export const CHAT_MESSAGE_MIN_LENGTH = 1;
export const CHAT_MESSAGE_MAX_LENGTH = 2000;
export const CHAT_PREVIEW_MAX_LENGTH = 120;
export const CHAT_DEFAULT_PAGE_LIMIT = 30;
export const CHAT_MAX_PAGE_LIMIT = 100;

export const CHAT_WS_NAMESPACE = "/chat";

export const CHAT_WS_EVENTS = {
  MESSAGE: "chat:message",
  READ: "chat:read",
  MESSAGE_DELETED: "chat:message_deleted",
  REACTION: "chat:reaction",
  TYPING: "chat:typing",
  PRESENCE: "chat:presence",
} as const;

export const CHAT_ERROR_CODES = {
  NOT_FRIENDS: "CHAT_NOT_FRIENDS",
  BLOCKED: "CHAT_BLOCKED",
  CONVERSATION_NOT_FOUND: "CHAT_CONVERSATION_NOT_FOUND",
  MESSAGE_NOT_FOUND: "CHAT_MESSAGE_NOT_FOUND",
  MESSAGE_FORBIDDEN: "CHAT_MESSAGE_FORBIDDEN",
  INVALID_CONTENT: "CHAT_INVALID_CONTENT",
} as const;

export type ChatErrorCode =
  (typeof CHAT_ERROR_CODES)[keyof typeof CHAT_ERROR_CODES];

export type ChatReadOnlyReason = "not_friends" | "blocked";

export type DirectMessageDeliveryState = "sending" | "sent" | "failed";

export interface ChatPeerSummary {
  readonly userId: string;
  readonly username: string;
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
}

export interface ConversationSummary {
  readonly id: string;
  readonly conversationId: string;
  readonly peer: ChatPeerSummary;
  readonly lastMessageId: string | null;
  readonly lastMessagePreview: string | null;
  readonly lastMessageAt: string | null;
  readonly unreadCount: number;
  readonly peerLastReadAt: string | null;
  readonly canSend: boolean;
  readonly readOnlyReason: ChatReadOnlyReason | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface DirectMessageReaction {
  readonly emoji: string;
  readonly userId: string;
  readonly createdAt: string;
}

export interface DirectMessage {
  readonly id: string;
  readonly messageId: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly clientMessageId: string | null;
  readonly content: string;
  readonly deletedAt: string | null;
  readonly createdAt: string;
  readonly reactions?: readonly DirectMessageReaction[];
  readonly deliveryState?: DirectMessageDeliveryState;
}

export type ChatConversationsPage = CursorPage<ConversationSummary>;

export type ChatMessagesPage = CursorPage<DirectMessage>;

export interface ChatUnreadCount {
  readonly totalUnread: number;
}

export interface SendMessageInput {
  readonly conversationId: string;
  readonly content: string;
  readonly clientMessageId: string;
}

export interface ChatMessageEventPayload {
  readonly conversationId: string;
  readonly message: DirectMessage;
}

export interface ChatReadEventPayload {
  readonly conversationId: string;
  readonly readerId: string;
  readonly readAt: string;
}

export interface ChatMessageDeletedEventPayload {
  readonly conversationId: string;
  readonly messageId: string;
  readonly deletedAt: string;
}

export interface ChatMessageReactionEventPayload {
  readonly conversationId: string;
  readonly messageId: string;
  readonly reactions: readonly DirectMessageReaction[];
}

export interface ChatTypingEventPayload {
  readonly conversationId: string;
  readonly userId: string;
  readonly isTyping: boolean;
}

export interface ChatPresenceEventPayload {
  readonly userId: string;
  readonly online: boolean;
}
