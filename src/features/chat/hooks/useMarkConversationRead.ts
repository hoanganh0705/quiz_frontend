"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { coerceToApiError } from "@/lib/api";

import { CHAT_KEYS } from "@/features/chat/query-keys";
import { markConversationRead } from "@/features/chat/services";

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
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.conversations(),
      });
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.unreadCount(),
      });
    },
  });

  return {
    markRead: mutation.mutate,
    markReadAsync: mutation.mutateAsync,
    isMarking: mutation.isPending,
  };
}
