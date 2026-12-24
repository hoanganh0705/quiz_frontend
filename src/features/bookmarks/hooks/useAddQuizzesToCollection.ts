"use client";

import { useCallback } from "react";

import { addQuizzesToCollectionBulk } from "@/features/bookmarks/services";

import { useBulkCollectionQuizzes } from "./_bookmarkMutationHelpers";
import { useCollectionInvalidation } from "./useCollectionInvalidation";

import type { ApiError } from "@/lib/api";
import type { getUserCopy } from "@/lib/api/error-codes";
import type {
  OptimisticMutationKey,
  OptimisticMutationResult,
} from "@/lib/api/useOptimisticMutation";
import type {
  BulkAddResult,
  BulkOperationResult,
} from "@/features/bookmarks/types";

export interface UseAddQuizzesToCollectionOptions {
  onSuccess?: (result: BulkAddResult, quizIds: string[]) => void;
  onError?: (code: string) => void;
}

export type AddQuizzesMutationResult =
  OptimisticMutationResult<BulkAddResult> & {
    results?: BulkOperationResult[];
  };

export interface UseAddQuizzesToCollectionReturn {
  addQuizzes: (quizIds: string[]) => Promise<AddQuizzesMutationResult>;
  results: BulkOperationResult[];
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  lastError: ReturnType<typeof getUserCopy> | null;
  lastApiError: ApiError | null;
  reset: () => void;
}

const IDENTITY_OPTIMISTIC = (current: unknown) => current;
const NULL_KEY = null as unknown as OptimisticMutationKey;

export function useAddQuizzesToCollection(
  collectionId: string,
  options: UseAddQuizzesToCollectionOptions = {},
): UseAddQuizzesToCollectionReturn {
  const { invalidateQuizzes } = useCollectionInvalidation(collectionId);

  const runBulk = useCallback(
    (quizIds: string[]) => addQuizzesToCollectionBulk(collectionId, quizIds),
    [collectionId],
  );

  const {
    execute,
    results,
    isLoading,
    isSuccess,
    isError,
    lastError,
    lastApiError,
    reset,
  } = useBulkCollectionQuizzes<BulkAddResult>({
    key: NULL_KEY,
    optimisticData: IDENTITY_OPTIMISTIC,
    runBulk,
    afterSuccess: invalidateQuizzes,
    onSuccess: options.onSuccess,
    onError: options.onError,
  });

  return {
    addQuizzes: execute,
    results,
    isLoading,
    isSuccess,
    isError,
    lastError,
    lastApiError,
    reset,
  };
}
