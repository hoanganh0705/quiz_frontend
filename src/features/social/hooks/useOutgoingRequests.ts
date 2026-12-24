"use client";

import { useCallback } from "react";

import { toFriendRequest } from "@/features/social/dto-adapters";
import { getSentRequests } from "@/features/social/services";
import { SOCIAL_CACHE_KEYS } from "@/features/social/types";

import { singleCursorPage, useSocialCursorList } from "./useSocialCursorList";

import type { SocialFriendRequestDto } from "@/features/social/types";
import type { ApiError } from "@/lib/api";

export interface UseOutgoingRequestsResult {
  requests: readonly SocialFriendRequestDto[];
  isLoading: boolean;
  isStale: boolean;
  hasMore: boolean;
  loadMore: () => void;
  error: ApiError | null;
  retry: () => Promise<void>;
}

const OUTGOING_KEY = SOCIAL_CACHE_KEYS.makeOutgoingRequestsKey();

export function useOutgoingRequests(): UseOutgoingRequestsResult {
  const fetchPage = useCallback(async () => {
    const wire = await getSentRequests();
    const items = (wire.data ?? []).map((row) =>
      toFriendRequest(row, { direction: "outgoing" }),
    );
    return singleCursorPage(items);
  }, []);

  const { items, isLoading, isStale, hasMore, loadMore, error, retry } =
    useSocialCursorList<SocialFriendRequestDto>({
      key: OUTGOING_KEY,
      fetchPage,
    });

  return {
    requests: dedupeByAddressee(items),
    isLoading,
    isStale,
    hasMore,
    loadMore,
    error,
    retry,
  };
}

/**
 * The Sent list should show one row per recipient. If the backend
 * returns more than one pending friendship for the same addressee
 * (for example, a legacy row that survived an early bug where the
 * cancel endpoint was a no-op), collapse them down to the most
 * recently created one so the UI does not render duplicate rows.
 */
function dedupeByAddressee(
  items: readonly SocialFriendRequestDto[],
): readonly SocialFriendRequestDto[] {
  const byAddressee = new Map<string, SocialFriendRequestDto>();
  for (const item of items) {
    if (!item.addresseeId) {
      byAddressee.set(item.id, item);
      continue;
    }
    const existing = byAddressee.get(item.addresseeId);
    if (
      !existing ||
      Date.parse(item.createdAt) > Date.parse(existing.createdAt)
    ) {
      byAddressee.set(item.addresseeId, item);
    }
  }
  return Array.from(byAddressee.values());
}
