"use client";

import { useCallback, useState } from "react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { useOptimisticMutation } from "@/lib/api/useOptimisticMutation";

import { createCollection } from "@/features/bookmarks/api";

import {
  deriveOptimisticStatus,
  invalidateCollectionsCache,
  normalizeCollectionResponse,
} from "./_bookmarkMutationHelpers";
import { BOOKMARK_COLLECTIONS_KEY } from "./useCollections";

import type { ApiError } from "@/lib/api";
import type { UserCopyEntry } from "@/lib/api/error-codes";
import type { CreateCollectionDto } from "@/lib/api/generated/schemas";
import type { OptimisticMutationResult } from "@/lib/api/useOptimisticMutation";
import type { BookmarkCollection } from "@/features/bookmarks/types";

function generateOptimisticId(): string {
  return `optimistic-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export interface UseCreateCollectionOptions {
  onSuccess?: (collection: BookmarkCollection) => void;
  onError?: (code: string) => void;
}

export interface UseCreateCollectionReturn {
  create: (
    payload: CreateCollectionDto,
  ) => Promise<OptimisticMutationResult<BookmarkCollection>>;
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  lastError: UserCopyEntry | null;
  lastApiError: ApiError | null;
  conflictError: UserCopyEntry | null;
  reset: () => void;
}

export function useCreateCollection(
  options: UseCreateCollectionOptions = {},
): UseCreateCollectionReturn {
  const { onSuccess, onError } = options;

  const {
    mutate,
    lastResult,
    reset: resetOptimistic,
  } = useOptimisticMutation();
  const [conflictError, setConflictError] = useState<UserCopyEntry | null>(
    null,
  );

  const create = useCallback(
    async (payload: CreateCollectionDto) => {
      setConflictError(null);
      const optimisticId = generateOptimisticId();
      const payloadColor =
        (payload as unknown as { color?: string }).color ?? null;

      return mutate({
        key: BOOKMARK_COLLECTIONS_KEY,
        optimisticData: (current): BookmarkCollection[] => {
          const now = new Date().toISOString();
          const optimistic: BookmarkCollection = {
            collectionId: optimisticId,
            id: optimisticId,
            userId: "",
            name: payload.name,
            description: payload.description ?? null,
            color: payloadColor,
            quizCount: 0,
            createdAt: now,
            updatedAt: now,
          };
          return Array.isArray(current) ? [...current, optimistic] : [optimistic];
        },
        run: async () =>
          normalizeCollectionResponse(await createCollection(payload), {
            collectionId: optimisticId,
            name: payload.name,
            description: payload.description ?? null,
            color: payloadColor,
          }),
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
    create,
    ...deriveOptimisticStatus(lastResult),
    conflictError,
    reset,
  };
}
