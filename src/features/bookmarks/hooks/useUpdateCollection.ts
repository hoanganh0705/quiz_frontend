"use client";

import { useCallback, useState } from "react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { useOptimisticMutation } from "@/lib/api/useOptimisticMutation";

import { updateCollection } from "@/features/bookmarks/api";

import {
  deriveOptimisticStatus,
  invalidateCollectionsCache,
  normalizeCollectionResponse,
} from "./_bookmarkMutationHelpers";
import { BOOKMARK_COLLECTIONS_KEY } from "./useCollections";

import type { ApiError } from "@/lib/api";
import type { UserCopyEntry } from "@/lib/api/error-codes";
import type { UpdateCollectionDto } from "@/lib/api/generated/schemas";
import type { OptimisticMutationResult } from "@/lib/api/useOptimisticMutation";
import type { BookmarkCollection } from "@/features/bookmarks/types";

export interface UseUpdateCollectionOptions {
  onSuccess?: (collection: BookmarkCollection) => void;
  onError?: (code: string) => void;
}

export interface UseUpdateCollectionReturn {
  update: (
    collectionId: string,
    payload: UpdateCollectionDto,
  ) => Promise<OptimisticMutationResult<BookmarkCollection>>;
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  lastError: UserCopyEntry | null;
  lastApiError: ApiError | null;
  conflictError: UserCopyEntry | null;
  reset: () => void;
}

export function useUpdateCollection(
  options: UseUpdateCollectionOptions = {},
): UseUpdateCollectionReturn {
  const { onSuccess, onError } = options;

  const {
    mutate,
    lastResult,
    reset: resetOptimistic,
  } = useOptimisticMutation();
  const [conflictError, setConflictError] = useState<UserCopyEntry | null>(
    null,
  );

  const update = useCallback(
    async (collectionId: string, payload: UpdateCollectionDto) => {
      setConflictError(null);

      return mutate<BookmarkCollection[], BookmarkCollection>({
        key: BOOKMARK_COLLECTIONS_KEY,
        optimisticData: (current): BookmarkCollection[] => {
          if (!Array.isArray(current)) return current ?? [];

          return current.map((collection: BookmarkCollection) =>
            collection.collectionId !== collectionId
              ? collection
              : ({
                  ...collection,
                  name: payload.name ?? collection.name,
                  description:
                    "description" in payload
                      ? payload.description
                      : collection.description,
                  color: "color" in payload ? payload.color : collection.color,
                  updatedAt: new Date().toISOString(),
                } as BookmarkCollection),
          );
        },
        run: async () =>
          normalizeCollectionResponse(
            await updateCollection(collectionId, payload),
            {
              collectionId,
              name: payload.name ?? "",
            },
          ),
        onSuccess: (collection) => {
          invalidateCollectionsCache();
          onSuccess?.(collection);
        },
        onError: (apiError: ApiError | unknown) => {
          if (isApiError(apiError) && apiError.status === 409) {
            setConflictError(getUserCopy("COLLECTION_CONFLICT"));
          }
          onError?.(isApiError(apiError) ? apiError.code : "GLOBAL_UNKNOWN");
        },
      });
    },
    [mutate, onSuccess, onError],
  );

  const reset = useCallback(() => {
    resetOptimistic();
    setConflictError(null);
  }, [resetOptimistic]);

  return {
    update,
    ...deriveOptimisticStatus(lastResult),
    conflictError,
    reset,
  };
}
