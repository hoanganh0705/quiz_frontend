"use client";

import { useCallback } from "react";

import { toBlockedUser } from "@/features/social/dto-adapters";
import { getBlockedUsers } from "@/features/social/services";
import { SOCIAL_CACHE_KEYS } from "@/features/social/types";

import { singleCursorPage, useSocialCursorList } from "./useSocialCursorList";

import type { SocialBlockedUserDto } from "@/features/social/types";
import type { ApiError } from "@/lib/api";

export interface UseBlockedUsersResult {
  users: readonly SocialBlockedUserDto[];
  isLoading: boolean;
  isStale: boolean;
  hasMore: boolean;
  loadMore: () => void;
  error: ApiError | null;
  retry: () => Promise<void>;
}

const BLOCKED_KEY = SOCIAL_CACHE_KEYS.makeBlockedKey();

export function useBlockedUsers(): UseBlockedUsersResult {
  const fetchPage = useCallback(async () => {
    const wire = await getBlockedUsers();
    const items = (wire.data ?? []).map((row) => toBlockedUser(row));
    return singleCursorPage(items);
  }, []);

  const { items, isLoading, isStale, hasMore, loadMore, error, retry } =
    useSocialCursorList<SocialBlockedUserDto>({
      key: BLOCKED_KEY,
      fetchPage,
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
