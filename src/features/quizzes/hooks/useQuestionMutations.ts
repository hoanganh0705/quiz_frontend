"use client";

import { QUIZ_KEYS } from "@/features/quizzes/query-keys";
import {
  deleteVersionQuestion,
  updateVersionQuestion,
} from "@/features/quizzes/services/quizzes.service";

import {
  invalidateQuizQueryKeys,
  useSingleFlightMutation,
} from "./_singleFlightMutation";

import type { ApiError } from "@/lib/api";
import type {
  CreateQuestionDto,
  QuizAuthorQuestionDto,
} from "@/features/quizzes/types/author-dtos";

export interface UseUpdateVersionQuestionOptions {
  onSuccess?: (question: QuizAuthorQuestionDto) => void;
  onError?: (error: ApiError) => void;
}

export interface UseUpdateVersionQuestionReturn {
  updateQuestion: (
    quizId: string,
    versionId: string,
    questionId: string,
    payload: Omit<CreateQuestionDto, "position">,
  ) => Promise<QuizAuthorQuestionDto | null>;
  isSubmitting: boolean;
  error: ApiError | null;
  resetError: () => void;
}

export function useUpdateVersionQuestion(
  options: UseUpdateVersionQuestionOptions = {},
): UseUpdateVersionQuestionReturn {
  const { execute, isPending, error, resetError } = useSingleFlightMutation(
    async (
      quizId: string,
      versionId: string,
      questionId: string,
      payload: Omit<CreateQuestionDto, "position">,
    ) => {
      const updated = await updateVersionQuestion(
        quizId,
        versionId,
        questionId,
        payload,
      );
      invalidateQuizQueryKeys([QUIZ_KEYS.version(quizId, versionId)]);
      return updated;
    },
    { onSuccess: options.onSuccess, onError: options.onError },
  );

  return {
    updateQuestion: execute,
    isSubmitting: isPending,
    error,
    resetError,
  };
}

export interface UseDeleteVersionQuestionOptions {
  onSuccess?: (questionId: string) => void;
  onError?: (error: ApiError) => void;
}

export interface UseDeleteVersionQuestionReturn {
  deleteQuestion: (
    quizId: string,
    versionId: string,
    questionId: string,
  ) => Promise<boolean>;
  deletingQuestionId: string | null;
  isDeleting: boolean;
  error: ApiError | null;
  resetError: () => void;
}

export function useDeleteVersionQuestion(
  options: UseDeleteVersionQuestionOptions = {},
): UseDeleteVersionQuestionReturn {
  const { execute, activeId, error, resetError } = useSingleFlightMutation(
    async (
      quizId: string,
      versionId: string,
      questionId: string,
    ): Promise<boolean> => {
      await deleteVersionQuestion(quizId, versionId, questionId);
      invalidateQuizQueryKeys([
        QUIZ_KEYS.version(quizId, versionId),
        QUIZ_KEYS.versions(quizId),
      ]);
      options.onSuccess?.(questionId);
      return true;
    },
    {
      getActiveId: (_quizId, _versionId, questionId) => questionId,
      onError: options.onError,
    },
  );

  return {
    deleteQuestion: execute,
    deletingQuestionId: activeId,
    isDeleting: activeId !== null,
    error,
    resetError,
  };
}
