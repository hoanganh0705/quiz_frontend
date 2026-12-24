"use client";

import { QUIZ_KEYS } from "@/features/quizzes/query-keys";
import { deleteQuizVersion } from "@/features/quizzes/services/quizzes.service";

import {
  invalidateQuizQueryKeys,
  useSingleFlightMutation,
} from "./_singleFlightMutation";

import type { ApiError } from "@/lib/api";

export interface UseDeleteVersionOptions {
  onSuccess?: (versionId: string) => void;
  onError?: (apiError: ApiError) => void;
}

export interface UseDeleteVersionReturn {
  deleteVersion: (quizId: string, versionId: string) => Promise<boolean>;
  isLoading: boolean;
  deletingVersionId: string | null;
  error: ApiError | null;
  resetError: () => void;
}

export function useDeleteVersion(
  options: UseDeleteVersionOptions = {},
): UseDeleteVersionReturn {
  const { execute, activeId, error, resetError } = useSingleFlightMutation(
    async (quizId: string, versionId: string): Promise<boolean> => {
      await deleteQuizVersion(quizId, versionId);
      invalidateQuizQueryKeys([
        QUIZ_KEYS.versions(quizId),
        QUIZ_KEYS.version(quizId, versionId),
        QUIZ_KEYS.author(quizId),
        QUIZ_KEYS.mineAll(),
      ]);
      options.onSuccess?.(versionId);
      return true;
    },
    {
      getActiveId: (_quizId, versionId) => versionId,
      onError: options.onError,
    },
  );

  return {
    deleteVersion: execute,
    isLoading: activeId !== null,
    deletingVersionId: activeId,
    error,
    resetError,
  };
}
