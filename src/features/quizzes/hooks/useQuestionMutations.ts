"use client";

import { useCallback, useRef, useState } from "react";

import { getQueryClient } from "@/providers/QueryProvider";
import { isApiError, type ApiError } from "@/lib/api";

import { QUIZ_KEYS } from "@/features/quizzes/query-keys";
import {
  deleteVersionQuestion,
  updateVersionQuestion,
} from "@/features/quizzes/services/quizzes.service";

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
  const { onSuccess, onError } = options;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const inFlightRef = useRef<Promise<QuizAuthorQuestionDto | null> | null>(
    null,
  );

  const updateQuestion = useCallback(
    async (
      quizId: string,
      versionId: string,
      questionId: string,
      payload: Omit<CreateQuestionDto, "position">,
    ): Promise<QuizAuthorQuestionDto | null> => {
      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      setIsSubmitting(true);
      setError(null);

      const core = (async (): Promise<QuizAuthorQuestionDto | null> => {
        try {
          const updated = await updateVersionQuestion(
            quizId,
            versionId,
            questionId,
            payload,
          );
          const queryClient = getQueryClient();
          void queryClient.invalidateQueries({
            queryKey: QUIZ_KEYS.version(quizId, versionId),
          });
          onSuccess?.(updated);
          return updated;
        } catch (err) {
          if (isApiError(err)) {
            setError(err);
            onError?.(err);
            throw err;
          }
          throw err;
        }
      })();

      inFlightRef.current = core;

      try {
        return await core;
      } finally {
        inFlightRef.current = null;
        setIsSubmitting(false);
      }
    },
    [onSuccess, onError],
  );

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return { updateQuestion, isSubmitting, error, resetError };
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
  const { onSuccess, onError } = options;

  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<ApiError | null>(null);
  const inFlightRef = useRef<Promise<boolean> | null>(null);

  const deleteQuestion = useCallback(
    async (
      quizId: string,
      versionId: string,
      questionId: string,
    ): Promise<boolean> => {
      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      setDeletingQuestionId(questionId);
      setError(null);

      const core = (async (): Promise<boolean> => {
        try {
          await deleteVersionQuestion(quizId, versionId, questionId);
          const queryClient = getQueryClient();
          void queryClient.invalidateQueries({
            queryKey: QUIZ_KEYS.version(quizId, versionId),
          });
          void queryClient.invalidateQueries({
            queryKey: QUIZ_KEYS.versions(quizId),
          });
          onSuccess?.(questionId);
          return true;
        } catch (err) {
          if (isApiError(err)) {
            setError(err);
            onError?.(err);
            throw err;
          }
          throw err;
        }
      })();

      inFlightRef.current = core;

      try {
        return await core;
      } finally {
        inFlightRef.current = null;
        setDeletingQuestionId(null);
      }
    },
    [onSuccess, onError],
  );

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return {
    deleteQuestion,
    deletingQuestionId,
    isDeleting: deletingQuestionId !== null,
    error,
    resetError,
  };
}
