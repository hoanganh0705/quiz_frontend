"use client";

import { useCallback, useMemo, useState } from "react";

import { useQuery } from "@tanstack/react-query";

import { isApiError } from "@/lib/api";
import { broadcastBookmarksInvalidated } from "@/lib/api/core/bookmarks-broadcast-channel";
import { pushErrorToast } from "@/lib/toast";
import { getQueryClient } from "@/providers/QueryProvider";
import { useToast } from "@/providers/ToastProvider";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import {
  addBookmark,
  createCollection,
  getBookmarkStatus,
  removeBookmark,
} from "@/features/bookmarks/api";
import { BOOKMARK_KEYS } from "@/features/bookmarks/query-keys";
import { useUser } from "@/features/users/store/user-store";

import type { BookmarkStatusCollectionDto } from "@/lib/api/generated/schemas";

export interface UseQuizBookmarkCollectionsOptions {
  quizId: string;
  enabled: boolean;
}

export interface UseQuizBookmarkCollectionsResult {
  memberCollectionIds: ReadonlySet<string>;
  isLoadingStatus: boolean;
  togglingCollectionId: string | null;
  isCreatingAndSaving: boolean;
  toggleCollection: (collection: {
    collectionId: string;
    name: string;
  }) => Promise<void>;
  createAndBookmark: (name: string) => Promise<boolean>;
}

function extractStatusCollections(
  raw: unknown,
): ReadonlyArray<BookmarkStatusCollectionDto> {
  if (!raw || typeof raw !== "object") return [];
  const wrapped = raw as {
    data?: { collections?: BookmarkStatusCollectionDto[] };
    collections?: BookmarkStatusCollectionDto[];
  };
  if (Array.isArray(wrapped.data?.collections)) {
    return wrapped.data.collections;
  }
  if (Array.isArray(wrapped.collections)) {
    return wrapped.collections;
  }
  return [];
}

function extractCreatedCollectionId(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const wrapped = raw as {
    data?: { collectionId?: string; id?: string };
    collectionId?: string;
    id?: string;
  };
  return (
    wrapped.data?.collectionId ??
    wrapped.data?.id ??
    wrapped.collectionId ??
    wrapped.id ??
    null
  );
}

export function useQuizBookmarkCollections({
  quizId,
  enabled,
}: UseQuizBookmarkCollectionsOptions): UseQuizBookmarkCollectionsResult {
  const toast = useToast();
  const { isAuthenticated } = useAuthState();
  const currentUser = useUser();
  const [togglingCollectionId, setTogglingCollectionId] = useState<
    string | null
  >(null);
  const [isCreatingAndSaving, setIsCreatingAndSaving] = useState(false);

  const queryClient = getQueryClient();
  const statusQueryKey = useMemo(
    () => ["bookmark-status", quizId] as const,
    [quizId],
  );

  const statusQuery = useQuery(
    {
      queryKey: statusQueryKey,
      queryFn: async () => {
        const res = await getBookmarkStatus(quizId);
        return extractStatusCollections(res);
      },
      enabled: Boolean(isAuthenticated && enabled && quizId),
      staleTime: 10_000,
      refetchOnWindowFocus: false,
    },
    queryClient,
  );

  const memberCollectionIds = useMemo<ReadonlySet<string>>(() => {
    const ids = new Set<string>();
    for (const col of statusQuery.data ?? []) {
      if (col.collectionId) {
        ids.add(col.collectionId);
      }
    }
    return ids;
  }, [statusQuery.data]);

  const invalidateAll = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: statusQueryKey }),
      queryClient.invalidateQueries({ queryKey: ["bookmarked-quiz-ids"] }),
      queryClient.invalidateQueries({ queryKey: BOOKMARK_KEYS.all }),
    ]);
    if (currentUser?.userId) {
      broadcastBookmarksInvalidated({ userId: currentUser.userId });
    }
  }, [currentUser?.userId, queryClient, statusQueryKey]);

  const toggleCollection = useCallback(
    async (collection: { collectionId: string; name: string }) => {
      if (togglingCollectionId !== null || isCreatingAndSaving) return;

      const isCurrentlyMember = memberCollectionIds.has(
        collection.collectionId,
      );
      setTogglingCollectionId(collection.collectionId);

      try {
        if (isCurrentlyMember) {
          await removeBookmark(collection.collectionId, quizId);
          await invalidateAll();
          toast.success(
            "Removed from collection",
            `Removed from "${collection.name}".`,
          );
        } else {
          await addBookmark(collection.collectionId, { quizId });
          await invalidateAll();
          toast.success(
            "Saved to collection",
            `Added to "${collection.name}".`,
          );
        }
      } catch (err: unknown) {
        if (!isCurrentlyMember && isApiError(err) && err.status === 409) {
          await invalidateAll();
          toast.info(
            "Already in collection",
            `This quiz is already in "${collection.name}".`,
          );
          return;
        }
        pushErrorToast(
          toast,
          err,
          isCurrentlyMember
            ? "Could not remove bookmark"
            : "Could not save bookmark",
        );
      } finally {
        setTogglingCollectionId(null);
      }
    },
    [
      invalidateAll,
      isCreatingAndSaving,
      memberCollectionIds,
      quizId,
      toast,
      togglingCollectionId,
    ],
  );

  const createAndBookmark = useCallback(
    async (rawName: string): Promise<boolean> => {
      const trimmed = rawName.trim();
      if (!trimmed || isCreatingAndSaving || togglingCollectionId !== null) {
        return false;
      }

      setIsCreatingAndSaving(true);
      try {
        const created = await createCollection({ name: trimmed });
        const collectionId = extractCreatedCollectionId(created);
        if (!collectionId) {
          throw new Error("Collection created without an identifier.");
        }

        await addBookmark(collectionId, { quizId });
        await invalidateAll();
        toast.success(
          "Saved to new collection",
          `Created "${trimmed}" and saved this quiz.`,
        );
        return true;
      } catch (err: unknown) {
        pushErrorToast(toast, err, "Could not create collection");
        return false;
      } finally {
        setIsCreatingAndSaving(false);
      }
    },
    [invalidateAll, isCreatingAndSaving, quizId, toast, togglingCollectionId],
  );

  return {
    memberCollectionIds,
    isLoadingStatus: statusQuery.isLoading,
    togglingCollectionId,
    isCreatingAndSaving,
    toggleCollection,
    createAndBookmark,
  };
}
