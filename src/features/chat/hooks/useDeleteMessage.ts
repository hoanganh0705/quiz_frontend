"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { coerceToApiError } from "@/lib/api";

import { CHAT_KEYS } from "@/features/chat/query-keys";
import { deleteMessage } from "@/features/chat/services";

import type { InfiniteData } from "@tanstack/react-query";
import type { ApiError } from "@/lib/api";
import type { ChatMessagesPage } from "@/features/chat/types";

export function useDeleteMessage() {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    { conversationId: string; messageId: string; deletedAt: string },
    ApiError,
    { conversationId: string; messageId: string }
  >({
    mutationFn: async ({ messageId }) => {
      try {
        return await deleteMessage(messageId);
      } catch (err) {
        throw coerceToApiError(err);
      }
    },
    onSuccess: (deleted) => {
      queryClient.setQueriesData<InfiniteData<ChatMessagesPage>>(
        { queryKey: CHAT_KEYS.messages(deleted.conversationId) },
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.messageId === deleted.messageId
                  ? { ...item, content: "", deletedAt: deleted.deletedAt }
                  : item,
              ),
            })),
          };
        },
      );
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.conversations(),
      });
    },
  });

  return {
    deleteMessage: mutation.mutate,
    deleteMessageAsync: mutation.mutateAsync,
    isDeleting: mutation.isPending,
    error: mutation.error ?? null,
  };
}
