"use client";

import { useCallback, useState } from "react";

import { isApiError, useOptimisticToggle } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import {
  getBookmarkStatus,
  removeBookmarkFromCollection,
} from "@/features/bookmarks/api";
import { useUser } from "@/features/users/store/user-store";

import {
  broadcastBookmarksIfUser,
  buildBookmarkInvalidationKeys,
  rollbackOptimisticBookmarkedQuizIds,
} from "./_bookmarkMutationHelpers";

import type { OptimisticToggleError } from "@/lib/api";

export type UnbookmarkMutationOutcomeKind =
  | "success"
  | "already_unbookmarked"
  | "reverted"
  | "unauthenticated";

export interface UnbookmarkMutationOutcome {
  kind: UnbookmarkMutationOutcomeKind;
  cause: unknown;
}

export interface UseUnbookmarkQuizResult {
  isPending: boolean;
  lastError: OptimisticToggleError | null;
  lastOutcome: UnbookmarkMutationOutcome | null;
  unbookmark: () => Promise<void>;
}

function pushOptimisticBookmarkedQuizIdRemoval(quizId: string): void {
  getQueryClient().setQueriesData(
    { queryKey: ["bookmarked-quiz-ids"] },
    (current: unknown) => {
      const priorList = Array.isArray(current)
        ? (current as ReadonlyArray<{ quizId: string }>)
        : [];
      return priorList.filter((item) => item && item.quizId !== quizId);
    },
  );
}

export function useUnbookmarkQuiz(quizId: string): UseUnbookmarkQuizResult {
  const { isAuthenticated } = useAuthState();
  const currentUser = useUser();

  const [lastOutcome, setLastOutcome] =
    useState<UnbookmarkMutationOutcome | null>(null);

  const keysToInvalidate = buildBookmarkInvalidationKeys(
    isAuthenticated,
    quizId,
  );

  const wrappedToggle = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !quizId) {
      setLastOutcome({ kind: "unauthenticated", cause: null });
      return;
    }

    let statusCollections: ReadonlyArray<{ collectionId: string }> = [];
    try {
      const status = await getBookmarkStatus(quizId);
      const data = (
        status as unknown as {
          data?: { collections?: Array<{ collectionId: string }> };
        }
      )?.data;
      statusCollections = data?.collections ?? [];
    } catch {
      setLastOutcome({ kind: "reverted", cause: undefined });
      throw new Error("status fetch failed");
    }

    if (statusCollections.length === 0) {
      const qc = getQueryClient();
      await Promise.all(
        keysToInvalidate.map((key) => qc.invalidateQueries({ queryKey: key })),
      );
      broadcastBookmarksIfUser(currentUser?.userId);
      setLastOutcome({ kind: "already_unbookmarked", cause: null });
      return;
    }

    pushOptimisticBookmarkedQuizIdRemoval(quizId);

    try {
      await Promise.all(
        statusCollections.map((col) =>
          removeBookmarkFromCollection(col.collectionId, quizId),
        ),
      );
      broadcastBookmarksIfUser(currentUser?.userId);
      setLastOutcome({ kind: "success", cause: null });
    } catch (cause: unknown) {
      if (isApiError(cause) && cause.status === 404) {
        broadcastBookmarksIfUser(currentUser?.userId);
        setLastOutcome({ kind: "already_unbookmarked", cause: null });
        return;
      }

      await rollbackOptimisticBookmarkedQuizIds();
      setLastOutcome({ kind: "reverted", cause });
      throw cause;
    }
  }, [isAuthenticated, quizId, keysToInvalidate, currentUser?.userId]);

  const { status, lastError, toggle } = useOptimisticToggle({
    currentValue: true,
    toggle: wrappedToggle,
    keysToInvalidate,
  });

  const unbookmark = useCallback(async (): Promise<void> => {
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
    unbookmark,
  };
}
