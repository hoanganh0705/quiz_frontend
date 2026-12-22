import { orvalCustomInstance } from "../core/custom-instance";
import { projectWithId } from "../project-with-id";

import type { CursorPage } from "../use-cursor-paginated.types";

export type ChatApiReadOnlyReason = "not_friends" | "blocked";

export interface ChatApiPeerDto {
  readonly userId: string;
  readonly username: string;
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
}

export interface ChatApiConversationDto {
  readonly conversationId: string;
  readonly peer: ChatApiPeerDto;
  readonly lastMessageId: string | null;
  readonly lastMessagePreview: string | null;
  readonly lastMessageAt: string | null;
  readonly unreadCount: number;
  readonly peerLastReadAt: string | null;
  readonly canSend: boolean;
  readonly readOnlyReason: ChatApiReadOnlyReason | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ChatApiDirectMessageReactionDto {
  readonly emoji: string;
  readonly userId: string;
  readonly createdAt: string;
}

export interface ChatApiDirectMessageDto {
  readonly messageId: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly clientMessageId: string | null;
  readonly content: string;
  readonly deletedAt: string | null;
  readonly createdAt: string;
  readonly reactions?: readonly ChatApiDirectMessageReactionDto[];
}

export type ChatApiConversationRecord = ChatApiConversationDto & {
  readonly id: string;
};

export type ChatApiDirectMessageRecord = ChatApiDirectMessageDto & {
  readonly id: string;
};

interface ApiEnvelope<T> {
  data?: T;
}

interface CursorWireMeta {
  pagination?: {
    limit?: number;
    nextCursor?: string | null;
    hasNextPage?: boolean;
  };
}

interface CursorWireResponse<T> {
  data?: T[];
  meta?: CursorWireMeta;
}

function toCursorPage<T extends { id: string }>(
  items: readonly T[],
  meta?: CursorWireMeta,
): CursorPage<T> {
  const pagination = meta?.pagination;
  return {
    items,
    nextCursor: pagination?.nextCursor ?? null,
    hasNextPage: pagination?.hasNextPage ?? false,
    limit: pagination?.limit ?? items.length,
  };
}

export const EMPTY_CHAT_MESSAGES_PAGE: CursorPage<ChatApiDirectMessageRecord> =
  Object.freeze({
    items: [],
    nextCursor: null,
    hasNextPage: false,
    limit: 0,
  });

export const getChat = () => {
  const listConversations = async (params?: {
    cursor?: string | null;
    limit?: number;
    q?: string;
  }): Promise<CursorPage<ChatApiConversationRecord>> => {
    const wire = await orvalCustomInstance<
      CursorWireResponse<ChatApiConversationDto>
    >({
      url: "/api/v1/chat/conversations",
      method: "GET",
      params,
    });
    const items = projectWithId(wire.data ?? [], "conversationId");
    return toCursorPage(items, wire.meta);
  };

  const startConversation = async (
    friendId: string,
  ): Promise<ApiEnvelope<ChatApiConversationDto>> => {
    return orvalCustomInstance<ApiEnvelope<ChatApiConversationDto>>({
      url: `/api/v1/chat/conversations/with/${friendId}`,
      method: "POST",
    });
  };

  const listMessages = async (
    conversationId: string,
    params?: { cursor?: string | null; limit?: number },
  ): Promise<CursorPage<ChatApiDirectMessageRecord>> => {
    const wire = await orvalCustomInstance<
      CursorWireResponse<ChatApiDirectMessageDto>
    >({
      url: `/api/v1/chat/conversations/${conversationId}/messages`,
      method: "GET",
      params,
    });
    const items = projectWithId(wire.data ?? [], "messageId");
    return toCursorPage(items, wire.meta);
  };

  const sendMessage = async (
    conversationId: string,
    body: { content: string; clientMessageId?: string },
  ): Promise<ApiEnvelope<ChatApiDirectMessageDto>> => {
    return orvalCustomInstance<ApiEnvelope<ChatApiDirectMessageDto>>({
      url: `/api/v1/chat/conversations/${conversationId}/messages`,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      data: body,
    });
  };

  const markConversationRead = async (
    conversationId: string,
  ): Promise<ApiEnvelope<{ conversationId: string; readAt: string }>> => {
    return orvalCustomInstance<
      ApiEnvelope<{ conversationId: string; readAt: string }>
    >({
      url: `/api/v1/chat/conversations/${conversationId}/read`,
      method: "POST",
    });
  };

  const deleteMessage = async (
    messageId: string,
  ): Promise<
    ApiEnvelope<{
      conversationId: string;
      messageId: string;
      deletedAt: string;
    }>
  > => {
    return orvalCustomInstance<
      ApiEnvelope<{
        conversationId: string;
        messageId: string;
        deletedAt: string;
      }>
    >({
      url: `/api/v1/chat/messages/${messageId}`,
      method: "DELETE",
    });
  };

  const toggleReaction = async (
    messageId: string,
    emoji: string,
  ): Promise<
    ApiEnvelope<{
      conversationId: string;
      messageId: string;
      reactions: ChatApiDirectMessageReactionDto[];
    }>
  > => {
    return orvalCustomInstance<
      ApiEnvelope<{
        conversationId: string;
        messageId: string;
        reactions: ChatApiDirectMessageReactionDto[];
      }>
    >({
      url: `/api/v1/chat/messages/${messageId}/reactions`,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      data: { emoji },
    });
  };

  const getUnreadCount = async (): Promise<
    ApiEnvelope<{ totalUnread: number }>
  > => {
    return orvalCustomInstance<ApiEnvelope<{ totalUnread: number }>>({
      url: "/api/v1/chat/unread-count",
      method: "GET",
    });
  };

  return {
    listConversations,
    startConversation,
    listMessages,
    sendMessage,
    markConversationRead,
    deleteMessage,
    toggleReaction,
    getUnreadCount,
  };
};
