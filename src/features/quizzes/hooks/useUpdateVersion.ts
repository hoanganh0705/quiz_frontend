"use client";

import { updateQuizVersion } from "@/features/quizzes/services/quizzes.service";

import {
  unwrapEnvelopeOrThrow,
  useSingleFlightMutation,
} from "./_singleFlightMutation";

import type { ApiError } from "@/lib/api";
import type { UpdateQuizVersionDto } from "@/lib/api/generated/schemas";
import type { QuizVersionSummary } from "@/features/quizzes/types/quiz-version.types";

export interface UseUpdateVersionOptions {
  onSuccess?: (result: QuizVersionSummary) => void;
  onError?: (apiError: ApiError) => void;
}

export interface UseUpdateVersionReturn {
  updateVersion: (
    quizId: string,
    versionId: string,
    payload: UpdateQuizVersionDto,
  ) => Promise<QuizVersionSummary | null>;
  isLoading: boolean;
  error: ApiError | null;
  resetError: () => void;
}

export function useUpdateVersion(
  options: UseUpdateVersionOptions = {},
): UseUpdateVersionReturn {
  const { execute, isPending, error, resetError } = useSingleFlightMutation(
    async (
      quizId: string,
      versionId: string,
      payload: UpdateQuizVersionDto,
    ) => {
      const response = await updateQuizVersion(quizId, versionId, payload);
      return unwrapEnvelopeOrThrow<QuizVersionSummary>(
        response,
        "Unexpected response shape from PATCH /quizzes/:id/versions/:versionId",
      );
    },
    { onSuccess: options.onSuccess, onError: options.onError },
  );

  return { updateVersion: execute, isLoading: isPending, error, resetError };
}
