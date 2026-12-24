"use client";

import { useCallback, useState } from "react";

import { ApiError, isApiError } from "@/lib/api";
import { broadcastBookmarksInvalidated } from "@/lib/api/core/bookmarks-broadcast-channel";
import { getUserCopy } from "@/lib/api/error-codes";
import { useOptimisticMutation } from "@/lib/api/useOptimisticMutation";
import { getQueryClient } from "@/providers/QueryProvider";

import { BulkOperationValidationError } from "@/features/bookmarks/services";

import { bookmarkCollectionsKey } from "./use-bookmark-collections";
import { bookmarkedQuizIdsKey } from "./use-bookmarked-quiz-ids";
import { BOOKMARK_COLLECTIONS_KEY } from "./useCollections";

import type { UserCopyEntry } from "@/lib/api/error-codes";
import type {
  OptimisticMutationKey,
  OptimisticMutationResult,
} from "@/lib/api/useOptimisticMutation";
import type {
  BookmarkCollection,
  BulkOperationResult,
} from "@/features/bookmarks/types";

const KEY_MEMBERSHIP = bookmarkedQuizIdsKey() as unknown as readonly unknown[];
const KEY_COLLECTIONS =
  bookmarkCollectionsKey() as unknown as readonly unknown[];

export function buildBookmarkInvalidationKeys(
  isAuthenticated: boolean,
  quizId: string,
): readonly (readonly unknown[])[] {
  return isAuthenticated && quizId
    ? [KEY_MEMBERSHIP, KEY_COLLECTIONS, ["bookmark-status", quizId]]
    : [];
}

export async function rollbackOptimisticBookmarkedQuizIds(): Promise<void> {
  await getQueryClient().invalidateQueries({
    queryKey: ["bookmarked-quiz-ids"],
  });
}

export function broadcastBookmarksIfUser(userId?: string): void {
  if (userId) {
    broadcastBookmarksInvalidated({ userId });
  }
}

export function invalidateCollectionsCache(): void {
  void getQueryClient().invalidateQueries({
    queryKey: BOOKMARK_COLLECTIONS_KEY,
  });
}

export function deriveOptimisticStatus<T>(
  lastResult: OptimisticMutationResult<T> | null,
) {
  const isPending = lastResult !== null && lastResult.status === "pending";
  const isSuccess = lastResult !== null && lastResult.status === "success";
  const isError = lastResult !== null && lastResult.status === "reverted";

  const lastApiError: ApiError | null =
    isError && isApiError(lastResult.apiError)
      ? (lastResult.apiError as ApiError)
      : null;

  const lastError: UserCopyEntry | null =
    lastApiError !== null ? getUserCopy(lastApiError.code) : null;

  return { isPending, isSuccess, isError, lastApiError, lastError };
}

export function normalizeCollectionResponse(
  sdkResult: unknown,
  fallback: {
    collectionId: string;
    name: string;
    description?: string | null;
    color?: string | null;
  },
): BookmarkCollection {
  const data = (sdkResult as { data?: Record<string, unknown> })?.data;
  const id = (data?.collectionId as string) ?? fallback.collectionId;
  const now = new Date().toISOString();

  return {
    collectionId: id,
    id,
    userId: (data?.userId as string) ?? "",
    name: (data?.name as string) ?? fallback.name,
    description:
      (data?.description as string | null | undefined) ??
      fallback.description ??
      null,
    color:
      (data?.color as string | null | undefined) ?? fallback.color ?? null,
    quizCount: (data?.quizCount as number) ?? 0,
    createdAt: (data?.createdAt as string) ?? now,
    updatedAt: (data?.updatedAt as string) ?? now,
  };
}

export type BulkQuizzesMutationResult<TSummary> =
  OptimisticMutationResult<TSummary> & {
    results?: BulkOperationResult[];
  };

export interface UseBulkCollectionQuizzesConfig<TSummary> {
  key: OptimisticMutationKey;
  optimisticData: (current: unknown, quizIds: string[]) => unknown;
  runBulk: (quizIds: string[]) => Promise<{
    summary: TSummary;
    results: BulkOperationResult[];
  }>;
  afterSuccess?: () => void;
  afterError?: () => void;
  onSuccess?: (result: TSummary, quizIds: string[]) => void;
  onError?: (code: string) => void;
}

export function useBulkCollectionQuizzes<TSummary>(
  config: UseBulkCollectionQuizzesConfig<TSummary>,
) {
  const {
    key,
    optimisticData,
    runBulk,
    afterSuccess,
    afterError,
    onSuccess,
    onError,
  } = config;

  const {
    mutate,
    lastResult,
    reset: resetOptimistic,
  } = useOptimisticMutation();
  const [results, setResults] = useState<BulkOperationResult[]>([]);
  const [lastApiError, setLastApiError] = useState<ApiError | null>(null);

  const failValidation = useCallback(
    (message: string): BulkQuizzesMutationResult<TSummary> => {
      const error = ApiError.fromInput({
        status: 400,
        code: "BOOKMARK_VALIDATION",
        message,
      });
      setLastApiError(error);
      onError?.("BOOKMARK_VALIDATION");
      return { status: "reverted", apiError: error };
    },
    [onError],
  );

  const execute = useCallback(
    async (quizIds: string[]): Promise<BulkQuizzesMutationResult<TSummary>> => {
      setLastApiError(null);
      setResults([]);

      if (quizIds.length < 1) {
        return failValidation("At least 1 quiz ID is required");
      }
      if (quizIds.length > 100) {
        return failValidation("Maximum 100 quiz IDs allowed per operation");
      }

      let capturedResults: BulkOperationResult[] = [];

      try {
        const result = await mutate({
          key,
          optimisticData: (current) => optimisticData(current, quizIds),
          run: async () => {
            const response = await runBulk(quizIds);
            capturedResults = response.results;
            return response.summary;
          },
          onSuccess: (summary) => {
            setResults(capturedResults);
            afterSuccess?.();
            onSuccess?.(summary, quizIds);
          },
          onError: (apiError: ApiError | unknown) => {
            afterError?.();
            const code = isApiError(apiError)
              ? apiError.code
              : "GLOBAL_UNKNOWN";
            if (isApiError(apiError)) {
              setLastApiError(apiError);
            }
            onError?.(code);
          },
        });

        return result.status === "success"
          ? { ...result, results: capturedResults }
          : result;
      } catch (err) {
        if (err instanceof BulkOperationValidationError) {
          return failValidation(err.message);
        }

        const code = isApiError(err) ? err.code : "GLOBAL_UNKNOWN";
        const error = isApiError(err)
          ? err
          : ApiError.fromInput({
              status: 0,
              code: "GLOBAL_UNKNOWN",
              message: err instanceof Error ? err.message : String(err),
            });
        setLastApiError(error);
        onError?.(code);
        return { status: "reverted", apiError: error };
      }
    },
    [
      afterError,
      afterSuccess,
      failValidation,
      key,
      mutate,
      onError,
      onSuccess,
      optimisticData,
      runBulk,
    ],
  );

  const reset = useCallback(() => {
    resetOptimistic();
    setLastApiError(null);
    setResults([]);
  }, [resetOptimistic]);

  return {
    execute,
    results,
    isLoading: lastResult !== null && lastResult.status === "pending",
    isSuccess: lastResult !== null && lastResult.status === "success",
    isError: lastResult !== null && lastResult.status === "reverted",
    lastError: lastApiError !== null ? getUserCopy(lastApiError.code) : null,
    lastApiError,
    reset,
  };
}
