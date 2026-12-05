"use client";

import { useRouter } from "next/navigation";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { coerceToApiError } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { CHAT_KEYS } from "@/features/chat/query-keys";
import { startConversation } from "@/features/chat/services";

import type { ApiError } from "@/lib/api";
import type { ConversationSummary } from "@/features/chat/types";

export function useStartConversation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();

  const mutation = useMutation<ConversationSummary, ApiError, string>({
    mutationFn: async (friendId) => {
      try {
        return await startConversation(friendId);
      } catch (err) {
        throw coerceToApiError(err);
      }
    },
    onSuccess: (conversation) => {
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.conversations(),
      });
      router.push(`/messages?c=${conversation.conversationId}`);
    },
    onError: (err) => {
      pushErrorToast(toast, err, "Couldn't start conversation");
    },
  });

  return {
    startConversation: mutation.mutate,
    startConversationAsync: mutation.mutateAsync,
    isStarting: mutation.isPending,
    error: mutation.error ?? null,
  };
}
