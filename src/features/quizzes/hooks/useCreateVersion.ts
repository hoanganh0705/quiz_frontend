"use client";

import { createQuizVersion } from "@/features/quizzes/services/quizzes.service";

import {
  unwrapEnvelopeOrThrow,
  useSingleFlightMutation,
} from "./_singleFlightMutation";

import type { ApiError } from "@/lib/api";
import type { CreateQuizVersionDto } from "@/lib/api/generated/schemas";
import type { QuizVersionSummary } from "@/features/quizzes/types/quiz-version.types";

export interface UseCreateVersionOptions {
  onSuccess?: (result: QuizVersionSummary) => void;
  onError?: (apiError: ApiError) => void;
}

export interface UseCreateVersionReturn {
  createVersion: (
    quizId: string,
    payload: CreateQuizVersionDto,
  ) => Promise<QuizVersionSummary | null>;
  isLoading: boolean;
  error: ApiError | null;
  resetError: () => void;
}

export function useCreateVersion(
  options: UseCreateVersionOptions = {},
): UseCreateVersionReturn {
  const { execute, isPending, error, resetError } = useSingleFlightMutation(
    async (quizId: string, payload: CreateQuizVersionDto) => {
      const response = await createQuizVersion(quizId, payload);
      return unwrapEnvelopeOrThrow<QuizVersionSummary>(
        response,
        "Unexpected response shape from POST /quizzes/:id/versions",
      );
    },
    { onSuccess: options.onSuccess, onError: options.onError },
  );

  return { createVersion: execute, isLoading: isPending, error, resetError };
}
