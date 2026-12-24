"use client";

import { useCallback, useMemo } from "react";

import { getQueryClient } from "@/providers/QueryProvider";

import { removeQuizzesFromCollectionBulk } from "@/features/bookmarks/services";

import { useBulkCollectionQuizzes } from "./_bookmarkMutationHelpers";
import { collectionQuizzesQueryKey } from "./useCollectionInvalidation";

import type { ApiError } from "@/lib/api";
import type { getUserCopy } from "@/lib/api/error-codes";
import type { CursorPage } from "@/lib/api/use-cursor-paginated.types";
import type { OptimisticMutationResult } from "@/lib/api/useOptimisticMutation";
import type {
  BulkOperationResult,
  BulkRemoveResult,
  CollectionQuiz,
} from "@/features/bookmarks/types";

function filterRemovedQuizzes(current: unknown, quizIds: string[]): unknown {
  const removedSet = new Set(quizIds);

  if (Array.isArray(current)) {
    return (current as CollectionQuiz[]).filter(
      (quiz) => !removedSet.has(quiz.quizId),
    );
  }

  if (
    current &&
    typeof current === "object" &&
    "items" in current &&
    Array.isArray((current as CursorPage<CollectionQuiz>).items)
  ) {
    const page = current as CursorPage<CollectionQuiz>;
    return {
      ...page,
      items: page.items.filter((quiz) => !removedSet.has(quiz.quizId)),
    };
  }

  return current;
}

export interface UseRemoveQuizzesFromCollectionOptions {
  onSuccess?: (result: BulkRemoveResult, quizIds: string[]) => void;
  onError?: (code: string) => void;
}

export type RemoveQuizzesMutationResult =
  OptimisticMutationResult<BulkRemoveResult> & {
    results?: BulkOperationResult[];
  };

export interface UseRemoveQuizzesFromCollectionReturn {
  removeQuizzes: (quizIds: string[]) => Promise<RemoveQuizzesMutationResult>;
  results: BulkOperationResult[];
  isLoading: boolean;
  isRemoving: boolean;
  isSuccess: boolean;
  isError: boolean;
  lastError: ReturnType<typeof getUserCopy> | null;
  lastApiError: ApiError | null;
  reset: () => void;
}

export function useRemoveQuizzesFromCollection(
  collectionId: string,
  options: UseRemoveQuizzesFromCollectionOptions = {},
): UseRemoveQuizzesFromCollectionReturn {
  const queryKey = useMemo(
    () => collectionQuizzesQueryKey(collectionId),
    [collectionId],
  );

  const invalidate = useCallback(() => {
    void getQueryClient().invalidateQueries({ queryKey });
  }, [queryKey]);

  const runBulk = useCallback(
    (quizIds: string[]) =>
      removeQuizzesFromCollectionBulk(collectionId, quizIds),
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
  } = useBulkCollectionQuizzes<BulkRemoveResult>({
    key: queryKey,
    optimisticData: filterRemovedQuizzes,
    runBulk,
    afterSuccess: invalidate,
    afterError: invalidate,
    onSuccess: options.onSuccess,
    onError: options.onError,
  });

  return {
    removeQuizzes: execute,
    results,
    isLoading,
    isRemoving: isLoading,
    isSuccess,
    isError,
    lastError,
    lastApiError,
    reset,
  };
}
