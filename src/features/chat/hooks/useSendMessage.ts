"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { coerceToApiError } from "@/lib/api";

import { CHAT_KEYS } from "@/features/chat/query-keys";
import { sendMessage } from "@/features/chat/services";
import {
  applyMessageToConversationsCache,
  scheduleChatInvalidation,
} from "@/features/chat/utils/chat-cache";

import type { InfiniteData } from "@tanstack/react-query";
import type { ApiError } from "@/lib/api";
import type {
  ChatMessagesPage,
  DirectMessage,
  SendMessageInput,
} from "@/features/chat/types";

export interface UseSendMessageVariables {
  readonly conversationId: string;
  readonly content: string;
  readonly senderId: string;
  readonly clientMessageId?: string;
}

function createClientMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0;
    const v = char === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function upsertMessageInPages(
  data: InfiniteData<ChatMessagesPage> | undefined,
  nextMessage: DirectMessage,
): InfiniteData<ChatMessagesPage> | undefined {
  if (!data || data.pages.length === 0) return data;

  const firstPage = data.pages[0];
  const existsIdx = firstPage.items.findIndex(
    (item) =>
      item.messageId === nextMessage.messageId ||
      (nextMessage.clientMessageId !== null &&
        item.clientMessageId === nextMessage.clientMessageId),
  );

  const nextItems =
    existsIdx >= 0
      ? firstPage.items.map((item, idx) => (idx === existsIdx ? nextMessage : item))
      : [nextMessage, ...firstPage.items];

  return {
    ...data,
    pages: [{ ...firstPage, items: nextItems }, ...data.pages.slice(1)],
  };
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    DirectMessage,
    ApiError,
    UseSendMessageVariables,
    { clientMessageId: string; conversationId: string }
  >({
    mutationFn: async (variables) => {
      const clientMessageId = variables.clientMessageId ?? createClientMessageId();
      const input: SendMessageInput = {
        conversationId: variables.conversationId,
        content: variables.content.trim(),
        clientMessageId,
      };
      try {
        return await sendMessage(input);
      } catch (err) {
        throw coerceToApiError(err);
      }
    },
    onMutate: async (variables) => {
      const clientMessageId = variables.clientMessageId ?? createClientMessageId();
      const key = CHAT_KEYS.messages(variables.conversationId);
      await queryClient.cancelQueries({ queryKey: key });

      const optimistic: DirectMessage = {
        id: clientMessageId,
        messageId: clientMessageId,
        conversationId: variables.conversationId,
        senderId: variables.senderId,
        clientMessageId,
        content: variables.content.trim(),
        deletedAt: null,
        createdAt: new Date().toISOString(),
        deliveryState: "sending",
      };

      queryClient.setQueriesData<InfiniteData<ChatMessagesPage>>(
        { queryKey: key },
        (prev) => upsertMessageInPages(prev, optimistic),
      );

      return { clientMessageId, conversationId: variables.conversationId };
    },
    onSuccess: (saved, _variables, context) => {
      const conversationId = context?.conversationId ?? saved.conversationId;
      queryClient.setQueriesData<InfiniteData<ChatMessagesPage>>(
        { queryKey: CHAT_KEYS.messages(conversationId) },
        (prev) => upsertMessageInPages(prev, saved),
      );
      const updated = applyMessageToConversationsCache(queryClient, saved, {
        incrementUnread: false,
      });
      if (!updated) {
        scheduleChatInvalidation(queryClient, { conversations: true });
      }
    },
    onError: (_err, _variables, context) => {
      if (!context) return;
      queryClient.setQueriesData<InfiniteData<ChatMessagesPage>>(
        { queryKey: CHAT_KEYS.messages(context.conversationId) },
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.clientMessageId === context.clientMessageId
                  ? { ...item, deliveryState: "failed" as const }
                  : item,
              ),
            })),
          };
        },
      );
    },
  });

  const send: typeof mutation.mutate = (variables, options) => {
    const clientMessageId =
      variables.clientMessageId ?? createClientMessageId();
    return mutation.mutate({ ...variables, clientMessageId }, options);
  };

  const sendAsync: typeof mutation.mutateAsync = (variables, options) => {
    const clientMessageId =
      variables.clientMessageId ?? createClientMessageId();
    return mutation.mutateAsync({ ...variables, clientMessageId }, options);
  };

  return {
    send,
    sendAsync,
    isSending: mutation.isPending,
    error: mutation.error ?? null,
    reset: mutation.reset,
  };
}
