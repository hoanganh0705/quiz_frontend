"use client";

import { useCallback } from "react";

import { toFriendRequest } from "@/features/social/dto-adapters";
import { getPendingRequests } from "@/features/social/services";
import { SOCIAL_CACHE_KEYS } from "@/features/social/types";

import { singleCursorPage, useSocialCursorList } from "./useSocialCursorList";

import type { SocialFriendRequestDto } from "@/features/social/types";
import type { ApiError } from "@/lib/api";

export interface UseIncomingRequestsResult {
  requests: readonly SocialFriendRequestDto[];
  isLoading: boolean;
  isStale: boolean;
  hasMore: boolean;
  loadMore: () => void;
  error: ApiError | null;
  retry: () => Promise<void>;
}

const INCOMING_KEY = SOCIAL_CACHE_KEYS.makeIncomingRequestsKey();

export function useIncomingRequests(): UseIncomingRequestsResult {
  const fetchPage = useCallback(async () => {
    const wire = await getPendingRequests();
    const items = (wire.data ?? []).map((row) => toFriendRequest(row));
    return singleCursorPage(items);
  }, []);

  const { items, isLoading, isStale, hasMore, loadMore, error, retry } =
    useSocialCursorList<SocialFriendRequestDto>({
      key: INCOMING_KEY,
      fetchPage,
    });

  return {
    requests: items,
    isLoading,
    isStale,
    hasMore,
    loadMore,
    error,
    retry,
  };
}
