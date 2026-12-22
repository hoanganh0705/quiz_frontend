"use client";

import { useCallback, useEffect } from "react";

import { getBookmarksChannel } from "@/lib/api/core/bookmarks-broadcast-channel";
import { getCurrentTabId } from "@/lib/api/core/broadcast-channel";
import { getQueryClient } from "@/providers/QueryProvider";

import { useUser } from "@/features/users/store/user-store";

export type CollectionQuizzesInvalidatedEvent = {
  type: "collection/quizzes-invalidated";
  collectionId: string;
  userId: string;
  tabId: string;
  timestamp: number;
};

export type CollectionInvalidationEvent = CollectionQuizzesInvalidatedEvent;

export function broadcastCollectionQuizzesInvalidated(params: {
  collectionId: string;
  userId: string;
}): void {
  const channel = getBookmarksChannel();
  if (channel === null) {
    return;
  }

  const event: CollectionQuizzesInvalidatedEvent = {
    type: "collection/quizzes-invalidated",
    collectionId: params.collectionId,
    userId: params.userId,
    tabId: getCurrentTabId(),
    timestamp: Date.now(),
  };

  channel.postMessage(event);
}

export function collectionQuizzesQueryKey(collectionId: string) {
  return ["bookmark-collections", "detail", collectionId, "quizzes"] as const;
}

export async function invalidateCollectionQuizzesCache(
  collectionId: string,
): Promise<void> {
  const key = collectionQuizzesQueryKey(collectionId);
  const qc = getQueryClient();
  await qc.invalidateQueries({ queryKey: key });
}

export async function invalidateCollectionCache(
  collectionId: string,
): Promise<void> {
  await invalidateCollectionQuizzesCache(collectionId);
}

function handleBookmarkMessage(event: MessageEvent): void {
  const data = event.data as Partial<CollectionInvalidationEvent>;

  if (!data.type || !data.type.startsWith("collection/")) {
    return;
  }

  if (!data.tabId || typeof data.tabId !== "string") {
    return;
  }

  const myTabId = getCurrentTabId();
  if (data.tabId === myTabId) {
    return;
  }

  if (data.type === "collection/quizzes-invalidated" && data.collectionId) {
    void invalidateCollectionQuizzesCache(data.collectionId);
  }
}

let isSubscribed = false;

function ensureSubscribed(): void {
  if (isSubscribed) return;

  const channel = getBookmarksChannel();
  if (channel === null) return;

  channel.addEventListener("message", handleBookmarkMessage);
  isSubscribed = true;
}

export interface UseCollectionInvalidationResult {
  invalidateQuizzes: () => void;
  invalidateAll: () => void;
}

export function useCollectionInvalidation(
  collectionId: string,
): UseCollectionInvalidationResult {
  const user = useUser();

  useEffect(() => {
    ensureSubscribed();
  }, []);

  const invalidateQuizzes = useCallback(() => {
    if (!collectionId || !user?.userId) return;

    void invalidateCollectionQuizzesCache(collectionId);

    broadcastCollectionQuizzesInvalidated({
      collectionId,
      userId: user.userId,
    });
  }, [collectionId, user?.userId]);

  return {
    invalidateQuizzes,
    invalidateAll: invalidateQuizzes,
  };
}
