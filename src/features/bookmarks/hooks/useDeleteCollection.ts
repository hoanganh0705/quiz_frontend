"use client";

import { useCallback } from "react";

import { isApiError } from "@/lib/api";
import { useOptimisticMutation } from "@/lib/api/useOptimisticMutation";

import { deleteCollection } from "@/features/bookmarks/api";

import {
  deriveOptimisticStatus,
  invalidateCollectionsCache,
} from "./_bookmarkMutationHelpers";
import { BOOKMARK_COLLECTIONS_KEY } from "./useCollections";

import type { ApiError } from "@/lib/api";
import type { UserCopyEntry } from "@/lib/api/error-codes";
import type { OptimisticMutationResult } from "@/lib/api/useOptimisticMutation";
import type { BookmarkCollection } from "@/features/bookmarks/types";

export interface UseDeleteCollectionOptions {
  onSuccess?: () => void;
  onError?: (code: string) => void;
}

export interface UseDeleteCollectionReturn {
  remove: (collectionId: string) => Promise<OptimisticMutationResult<void>>;
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  lastError: UserCopyEntry | null;
  lastApiError: ApiError | null;
  reset: () => void;
}

export function useDeleteCollection(
  options: UseDeleteCollectionOptions = {},
): UseDeleteCollectionReturn {
  const { onSuccess, onError } = options;

  const {
    mutate,
    lastResult,
    reset: resetOptimistic,
  } = useOptimisticMutation();

  const remove = useCallback(
    async (collectionId: string) =>
      mutate<BookmarkCollection[], void>({
        key: BOOKMARK_COLLECTIONS_KEY,
        optimisticData: (current): BookmarkCollection[] =>
          Array.isArray(current)
            ? current.filter(
                (c: BookmarkCollection) => c.collectionId !== collectionId,
              )
            : (current ?? []),
        run: async () => {
          await deleteCollection(collectionId);
        },
        onSuccess: () => {
          invalidateCollectionsCache();
          onSuccess?.();
        },
        onError: (apiError: ApiError | unknown) => {
          if (isApiError(apiError) && apiError.status === 404) {
            invalidateCollectionsCache();
            return;
          }
          onError?.(isApiError(apiError) ? apiError.code : "GLOBAL_UNKNOWN");
        },
      }),
    [mutate, onSuccess, onError],
  );

  const reset = useCallback(() => {
    resetOptimistic();
  }, [resetOptimistic]);

  return {
    remove,
    ...deriveOptimisticStatus(lastResult),
    reset,
  };
}
