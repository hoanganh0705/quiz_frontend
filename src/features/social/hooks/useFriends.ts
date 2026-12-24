"use client";

import { useCallback, useMemo } from "react";

import { toSocialUserSummaryFromFriendRow } from "@/features/social/dto-adapters";
import { getFriendsOfUser } from "@/features/social/services";
import { SOCIAL_CACHE_KEYS } from "@/features/social/types";

import { useSocialCursorList } from "./useSocialCursorList";

import type { SocialUserSummaryDto } from "@/features/social/types";
import type { ApiError } from "@/lib/api";

export interface UseFriendsResult {
  users: readonly SocialUserSummaryDto[];
  isLoading: boolean;
  isStale: boolean;
  hasMore: boolean;
  loadMore: () => void;
  error: ApiError | null;
  retry: () => Promise<void>;
}

const FRIENDS_EMPTY_ERROR_CODES = ["USER_NOT_FOUND"] as const;

export function useFriends(userId: string | null): UseFriendsResult {
  const key = useMemo<readonly unknown[] | null>(
    () => (userId === null ? null : SOCIAL_CACHE_KEYS.makeFriendsKey(userId)),
    [userId],
  );

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      const wire = await getFriendsOfUser(userId as string, {
        limit: 25,
        cursor,
      });
      const items = (wire.data ?? []).map((row) =>
        toSocialUserSummaryFromFriendRow(row),
      );
      const pagination = wire.meta?.pagination;
      return {
        items,
        nextCursor:
          typeof pagination?.nextCursor === "string"
            ? pagination.nextCursor
            : null,
        hasNextPage: pagination?.hasNextPage ?? false,
        limit: pagination?.limit ?? items.length,
      };
    },
    [userId],
  );

  const { items, isLoading, isStale, hasMore, loadMore, error, retry } =
    useSocialCursorList<SocialUserSummaryDto>({
      key,
      fetchPage,
      emptyOnErrorCodes: FRIENDS_EMPTY_ERROR_CODES,
    });

  return {
    users: items,
    isLoading,
    isStale,
    hasMore,
    loadMore,
    error,
    retry,
  };
}
