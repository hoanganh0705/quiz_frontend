import { getChat, unwrapEnvelope } from "@/lib/api";

import type {
  ChatConversationsPage,
  ChatMessagesPage,
  ChatUnreadCount,
  ConversationSummary,
  DirectMessage,
  DirectMessageReaction,
  SendMessageInput,
} from "@/features/chat/types";

export async function listConversations(params?: {
  cursor?: string | null;
  limit?: number;
  q?: string;
}): Promise<ChatConversationsPage> {
  return getChat().listConversations(params);
}

export async function startConversation(
  friendId: string,
): Promise<ConversationSummary> {
  const response = await getChat().startConversation(friendId);
  const raw = unwrapEnvelope(
    response,
    "Start conversation response missing data envelope",
  );
  return { ...raw, id: raw.conversationId };
}

export async function listMessages(
  conversationId: string,
  params?: { cursor?: string | null; limit?: number },
): Promise<ChatMessagesPage> {
  return getChat().listMessages(conversationId, params);
}

export async function sendMessage(
  input: SendMessageInput,
): Promise<DirectMessage> {
  const response = await getChat().sendMessage(input.conversationId, {
    content: input.content,
    clientMessageId: input.clientMessageId,
  });
  const raw = unwrapEnvelope(
    response,
    "Send message response missing data envelope",
  );
  return { ...raw, id: raw.messageId, deliveryState: "sent" };
}

export async function markConversationRead(
  conversationId: string,
): Promise<{ conversationId: string; readAt: string }> {
  const response = await getChat().markConversationRead(conversationId);
  return unwrapEnvelope(
    response,
    "Mark conversation read response missing data envelope",
  );
}

export async function deleteMessage(messageId: string): Promise<{
  conversationId: string;
  messageId: string;
  deletedAt: string;
}> {
  const response = await getChat().deleteMessage(messageId);
  return unwrapEnvelope(
    response,
    "Delete message response missing data envelope",
  );
}

export async function toggleMessageReaction(
  messageId: string,
  emoji: string,
): Promise<{
  conversationId: string;
  messageId: string;
  reactions: DirectMessageReaction[];
}> {
  const response = await getChat().toggleReaction(messageId, emoji);
  return unwrapEnvelope(
    response,
    "Toggle reaction response missing data envelope",
  );
}

export async function getChatUnreadCount(): Promise<ChatUnreadCount> {
  const response = await getChat().getUnreadCount();
  return unwrapEnvelope(
    response,
    "Unread count response missing data envelope",
  );
}
