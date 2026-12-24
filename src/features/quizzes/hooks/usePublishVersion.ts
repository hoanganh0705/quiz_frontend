"use client";

import { QUIZ_KEYS } from "@/features/quizzes/query-keys";
import { publishQuizVersion } from "@/features/quizzes/services/quizzes.service";

import {
  invalidateQuizQueryKeys,
  unwrapEnvelopeOrThrow,
  useSingleFlightMutation,
} from "./_singleFlightMutation";

import type { ApiError } from "@/lib/api";
import type { QuizVersionSummary } from "@/features/quizzes/types/quiz-version.types";

export interface UsePublishVersionOptions {
  onSuccess?: (result: QuizVersionSummary) => void;
  onError?: (apiError: ApiError) => void;
}

export interface UsePublishVersionReturn {
  publishVersion: (
    quizId: string,
    versionId: string,
  ) => Promise<QuizVersionSummary | null>;
  isLoading: boolean;
  error: ApiError | null;
  resetError: () => void;
}

export function usePublishVersion(
  options: UsePublishVersionOptions = {},
): UsePublishVersionReturn {
  const { execute, isPending, error, resetError } = useSingleFlightMutation(
    async (quizId: string, versionId: string) => {
      const response = await publishQuizVersion(quizId, versionId);
      const version = unwrapEnvelopeOrThrow<QuizVersionSummary>(
        response,
        "Unexpected response shape from POST /quizzes/:id/versions/:versionId/publish",
      );
      invalidateQuizQueryKeys([
        QUIZ_KEYS.versions(quizId),
        QUIZ_KEYS.version(quizId, versionId),
        QUIZ_KEYS.author(quizId),
        QUIZ_KEYS.mineAll(),
        QUIZ_KEYS.detail(quizId),
        QUIZ_KEYS.aggregate(quizId),
      ]);
      return version;
    },
    { onSuccess: options.onSuccess, onError: options.onError },
  );

  return { publishVersion: execute, isLoading: isPending, error, resetError };
}
