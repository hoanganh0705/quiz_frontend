"use client";

import { useCallback, useMemo } from "react";

import { MUTUAL_LIST_PAGE_SIZE } from "@/features/social/mutual-count-invariants";
import { getMutualFriends } from "@/features/social/services/mutuals.service";

import { singleCursorPage, useSocialCursorList } from "./useSocialCursorList";

import type { SocialListVisibility } from "@/features/social/social-list-visibility";
import type { SocialMutualDto } from "@/features/social/types";
import type { ApiError } from "@/lib/api";

export interface UseMutualFriendsResult {
  items: readonly SocialMutualDto[];
  total: number;
  visibility: SocialListVisibility;
  isLoading: boolean;
  isStale: boolean;
  error: ApiError | null;
  loadMore: () => void;
  hasMore: boolean;
  retry: () => Promise<void>;
}

export function resolveMutualVisibility(
  code: string | undefined,
): SocialListVisibility {
  if (code === "SOCIAL_USER_BLOCKED") return "blocked_by_viewer";
  if (code === "SOCIAL_BLOCKED_USER") return "blocked_viewer";
  if (code === "SOCIAL_FRIEND_LIST_FORBIDDEN") return "private";
  if (code === "SOCIAL_USER_NOT_FOUND") return "not_found";
  return "visible";
}

export function useMutualFriends(
  targetUserId: string | null,
): UseMutualFriendsResult {
  const key = useMemo<readonly unknown[] | null>(
    () =>
      targetUserId === null
        ? null
        : (["social", "mutual-friends", targetUserId] as const),
    [targetUserId],
  );

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      const result = await getMutualFriends(targetUserId as string, {
        ...(cursor ? { cursor } : {}),
        limit: MUTUAL_LIST_PAGE_SIZE,
      });
      return singleCursorPage(result.items, MUTUAL_LIST_PAGE_SIZE);
    },
    [targetUserId],
  );

  const list = useSocialCursorList<SocialMutualDto>({
    key,
    fetchPage,
    emptyOnNotFound: false,
  });

  if (!list.isEnabled) {
    return {
      items: [],
      total: 0,
      visibility: "not_found",
      isLoading: false,
      isStale: false,
      error: null,
      hasMore: false,
      loadMore: list.loadMore,
      retry: list.retry,
    };
  }

  const visibility = resolveMutualVisibility(list.error?.code);
  const items = visibility !== "visible" ? [] : list.items;
  const total = visibility !== "visible" ? 0 : list.items.length;
  const error =
    visibility !== "visible" && list.error !== null ? null : list.error;

  return {
    items,
    total,
    visibility,
    isLoading: list.isLoading,
    isStale: list.isStale,
    error,
    hasMore: list.hasMore,
    loadMore: list.loadMore,
    retry: list.retry,
  };
}
