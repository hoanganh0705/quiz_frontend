"use client";

import { useCallback } from "react";

import { createQuiz } from "@/features/quizzes/services/quizzes.service";

import {
  unwrapEnvelopeOrThrow,
  useSingleFlightMutation,
} from "./_singleFlightMutation";

import type { ApiError } from "@/lib/api";
import type { CreateQuizDto } from "@/lib/api/generated/schemas";
import type { QuizCreateFormValues } from "@/lib/forms";
import type {
  CreateQuizSuccessResult,
  SlugAvailabilityResult,
} from "@/features/quizzes/types/quiz-create-form.types";

export interface UseCreateQuizOptions {
  onSuccess?: (result: CreateQuizSuccessResult) => void;
  onError?: (apiError: ApiError) => void;
}

export interface UseCreateQuizReturn {
  submit: (
    values: QuizCreateFormValues,
    options?: {
      skipAcknowledgements?: boolean;
    },
  ) => Promise<CreateQuizSuccessResult | null>;
  isSubmitting: boolean;
  error: ApiError | null;
  resetError: () => void;
}

function buildPayload(values: QuizCreateFormValues): CreateQuizDto {
  return {
    title: values.title,
    description: values.description ?? undefined,
    slug: values.slug ?? undefined,
    requirements: values.requirements ?? undefined,
    imagePublicId: values.imagePublicId ?? undefined,
    categoryId: values.categoryId ?? undefined,
    initialVersion: values.initialVersion,
  };
}

export function useCreateQuiz(
  options: UseCreateQuizOptions = {},
): UseCreateQuizReturn {
  const { execute, isPending, error, resetError } = useSingleFlightMutation(
    async (values: QuizCreateFormValues): Promise<CreateQuizSuccessResult> => {
      const response = await createQuiz(buildPayload(values));
      const quiz = unwrapEnvelopeOrThrow<{ quizId: string; slug: string }>(
        response,
        "Unexpected response shape from POST /quizzes",
      );
      if (!quiz.quizId) {
        throw new Error("Unexpected response shape from POST /quizzes");
      }
      return { id: quiz.quizId, slug: quiz.slug };
    },
    { onSuccess: options.onSuccess, onError: options.onError },
  );

  const submit = useCallback(
    async (
      values: QuizCreateFormValues,
      opts?: { skipAcknowledgements?: boolean },
    ): Promise<CreateQuizSuccessResult | null> => {
      if (!opts?.skipAcknowledgements && !values.acknowledgements) {
        return null;
      }
      return execute(values);
    },
    [execute],
  );

  return { submit, isSubmitting: isPending, error, resetError };
}

export type { SlugAvailabilityResult };
