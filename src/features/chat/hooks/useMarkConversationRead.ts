"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { coerceToApiError } from "@/lib/api";

import { markConversationRead } from "@/features/chat/services";
import {
  clearConversationUnreadInCache,
  scheduleChatInvalidation,
} from "@/features/chat/utils/chat-cache";

import type { ApiError } from "@/lib/api";

export function useMarkConversationRead() {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    { conversationId: string; readAt: string },
    ApiError,
    string
  >({
    mutationFn: async (conversationId) => {
      try {
        return await markConversationRead(conversationId);
      } catch (err) {
        throw coerceToApiError(err);
      }
    },
    onSuccess: (result) => {
      clearConversationUnreadInCache(queryClient, result.conversationId);
      scheduleChatInvalidation(queryClient, { unreadCount: true });
    },
  });

  return {
    markRead: mutation.mutate,
    markReadAsync: mutation.mutateAsync,
    isMarking: mutation.isPending,
  };
}
