"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { coerceToApiError } from "@/lib/api";

import { CHAT_KEYS } from "@/features/chat/query-keys";
import { toggleMessageReaction } from "@/features/chat/services";

import type { InfiniteData } from "@tanstack/react-query";
import type { ApiError } from "@/lib/api";
import type {
  ChatMessagesPage,
  DirectMessageReaction,
} from "@/features/chat/types";

export interface UseToggleReactionVariables {
  readonly conversationId: string;
  readonly messageId: string;
  readonly emoji: string;
  readonly userId: string;
}

export function useToggleReaction() {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    {
      conversationId: string;
      messageId: string;
      reactions: DirectMessageReaction[];
    },
    ApiError,
    UseToggleReactionVariables
  >({
    mutationFn: async ({ messageId, emoji }) => {
      try {
        return await toggleMessageReaction(messageId, emoji);
      } catch (err) {
        throw coerceToApiError(err);
      }
    },
    onMutate: async ({ conversationId, messageId, emoji, userId }) => {
      const key = CHAT_KEYS.messages(conversationId);
      queryClient.setQueriesData<InfiniteData<ChatMessagesPage>>(
        { queryKey: key },
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) => {
                if (item.messageId !== messageId) return item;
                const existing = item.reactions ?? [];
                const alreadyReacted = existing.some(
                  (r) => r.userId === userId && r.emoji === emoji,
                );
                const nextReactions: DirectMessageReaction[] = alreadyReacted
                  ? existing.filter(
                      (r) => !(r.userId === userId && r.emoji === emoji),
                    )
                  : [
                      ...existing,
                      {
                        emoji,
                        userId,
                        createdAt: new Date().toISOString(),
                      },
                    ];
                return { ...item, reactions: nextReactions };
              }),
            })),
          };
        },
      );
    },
    onSuccess: (result) => {
      queryClient.setQueriesData<InfiniteData<ChatMessagesPage>>(
        { queryKey: CHAT_KEYS.messages(result.conversationId) },
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.messageId === result.messageId
                  ? { ...item, reactions: result.reactions }
                  : item,
              ),
            })),
          };
        },
      );
    },
    onError: (_err, { conversationId }) => {
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.messages(conversationId),
      });
    },
  });

  return {
    toggleReaction: mutation.mutate,
    toggleReactionAsync: mutation.mutateAsync,
    isPending: mutation.isPending,
    error: mutation.error ?? null,
  };
}
