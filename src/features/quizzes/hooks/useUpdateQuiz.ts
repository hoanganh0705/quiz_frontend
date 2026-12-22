"use client";

import { useCallback } from "react";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { QUIZ_KEYS } from "@/features/quizzes/query-keys";
import { updateQuiz } from "@/features/quizzes/services/quizzes.service";

import type { UpdateQuizDto } from "@/lib/api/generated/schemas";

export interface UseUpdateQuizOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export interface UseUpdateQuizReturn {
  update: (quizId: string, payload: UpdateQuizDto) => Promise<void>;
  isUpdating: boolean;
}

export function useUpdateQuiz(
  options: UseUpdateQuizOptions = {},
): UseUpdateQuizReturn {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    void,
    unknown,
    { quizId: string; payload: UpdateQuizDto }
  >({
    mutationFn: async ({ quizId, payload }) => {
      await updateQuiz(quizId, payload);
    },
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: QUIZ_KEYS.author(variables.quizId),
        }),
        queryClient.invalidateQueries({
          queryKey: QUIZ_KEYS.detail(variables.quizId),
        }),
        queryClient.invalidateQueries({
          queryKey: QUIZ_KEYS.mineAll(),
        }),
      ]);
      options.onSuccess?.();
    },
    onError: (error) => {
      options.onError?.(error);
    },
  });

  const update = useCallback(
    async (quizId: string, payload: UpdateQuizDto) => {
      await mutation.mutateAsync({ quizId, payload });
    },
    [mutation],
  );

  return {
    update,
    isUpdating: mutation.isPending,
  };
}
