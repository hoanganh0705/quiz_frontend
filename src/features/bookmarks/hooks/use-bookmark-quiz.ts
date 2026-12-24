"use client";

import { useCallback, useState } from "react";

import { isApiError, useOptimisticToggle } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { addBookmark } from "@/features/bookmarks/api";
import { buildBookmarkedQuizIdSet } from "@/features/bookmarks/hooks/use-bookmarked-quiz-ids";
import { useDefaultCollectionId } from "@/features/bookmarks/hooks/use-default-collection-id";
import { useUser } from "@/features/users/store/user-store";

import {
  broadcastBookmarksIfUser,
  buildBookmarkInvalidationKeys,
  rollbackOptimisticBookmarkedQuizIds,
} from "./_bookmarkMutationHelpers";

import type { OptimisticToggleError } from "@/lib/api";

export type BookmarkMutationOutcomeKind =
  | "success"
  | "already_bookmarked"
  | "no_collection"
  | "reverted"
  | "unauthenticated";

export interface BookmarkMutationOutcome {
  kind: BookmarkMutationOutcomeKind;
  cause: unknown;
}

export interface UseBookmarkQuizResult {
  isPending: boolean;
  lastError: OptimisticToggleError | null;
  lastOutcome: BookmarkMutationOutcome | null;
  bookmark: () => Promise<void>;
}

function pushOptimisticBookmarkedQuizIds(quizId: string): void {
  getQueryClient().setQueriesData(
    { queryKey: ["bookmarked-quiz-ids"] },
    (current: unknown) => [
      ...(Array.isArray(current) ? current : []),
      {
        bookmarkId: `optimistic-${quizId}`,
        quizId,
        quizTitle: "",
        quizSlug: "",
        quizImageUrl: null,
        quizIsFeatured: false,
        notes: null,
        bookmarkedAt: new Date().toISOString(),
      },
    ],
  );
}

export function useBookmarkQuiz(quizId: string): UseBookmarkQuizResult {
  const { isAuthenticated } = useAuthState();
  const { defaultCollectionId, isLoading: defaultCollectionLoading } =
    useDefaultCollectionId();
  const currentUser = useUser();

  const [lastOutcome, setLastOutcome] =
    useState<BookmarkMutationOutcome | null>(null);

  const keysToInvalidate = buildBookmarkInvalidationKeys(
    isAuthenticated,
    quizId,
  );

  const wrappedToggle = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !quizId) {
      setLastOutcome({ kind: "unauthenticated", cause: null });
      return;
    }

    if (defaultCollectionLoading || defaultCollectionId === null) {
      setLastOutcome({ kind: "no_collection", cause: null });
      return;
    }

    pushOptimisticBookmarkedQuizIds(quizId);

    try {
      await addBookmark(defaultCollectionId, { quizId });
      broadcastBookmarksIfUser(currentUser?.userId);
      setLastOutcome({ kind: "success", cause: null });
    } catch (cause: unknown) {
      if (isApiError(cause) && cause.status === 409) {
        broadcastBookmarksIfUser(currentUser?.userId);
        setLastOutcome({ kind: "already_bookmarked", cause: null });
        return;
      }

      await rollbackOptimisticBookmarkedQuizIds();
      setLastOutcome({ kind: "reverted", cause });
      throw cause;
    }
  }, [
    isAuthenticated,
    quizId,
    defaultCollectionId,
    defaultCollectionLoading,
    currentUser?.userId,
  ]);

  const { status, lastError, toggle } = useOptimisticToggle({
    currentValue: false,
    toggle: wrappedToggle,
    keysToInvalidate,
  });

  const bookmark = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !quizId) {
      setLastOutcome({ kind: "unauthenticated", cause: null });
      return;
    }
    await toggle();
  }, [isAuthenticated, quizId, toggle]);

  return {
    isPending: status === "pending",
    lastError,
    lastOutcome,
    bookmark,
  };
}

export { buildBookmarkedQuizIdSet };
