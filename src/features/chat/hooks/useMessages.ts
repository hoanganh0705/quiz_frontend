"use client";

import { useMemo } from "react";

import { useCursorPaginated } from "@/lib/api";
import { EMPTY_CHAT_MESSAGES_PAGE } from "@/lib/api/chat/chat.api";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { CHAT_KEYS } from "@/features/chat/query-keys";
import { listMessages } from "@/features/chat/services";

import type { ApiError } from "@/lib/api";
import type { CursorFetcherArgs } from "@/lib/api/use-cursor-paginated.types";
import type { ChatMessagesPage, DirectMessage } from "@/features/chat/types";

export interface UseMessagesResult {
  /** Chronological (oldest -> newest) messages for rendering in the thread. */
  readonly messages: readonly DirectMessage[];
  readonly isLoading: boolean;
  readonly isLoadingOlder: boolean;
  readonly hasOlder: boolean;
  readonly loadOlder: () => void;
  readonly error: ApiError | null;
  readonly refresh: () => Promise<void>;
}

export function useMessages(conversationId: string | null): UseMessagesResult {
  const { isAuthenticated } = useAuthSession();

  const key = useMemo(
    () => CHAT_KEYS.messages(conversationId ?? "__none__"),
    [conversationId],
  );

  const params = useMemo(
    () => ({ conversationId: conversationId ?? "" }),
    [conversationId],
  );

  const fetcher = useMemo(
    () =>
      async ({
        cursor,
      }: CursorFetcherArgs<{ conversationId: string }>): Promise<ChatMessagesPage> => {
        if (!conversationId) {
          return EMPTY_CHAT_MESSAGES_PAGE;
        }
        return listMessages(conversationId, {
          ...(cursor ? { cursor } : {}),
        });
      },
    [conversationId],
  );

  const enabled = Boolean(isAuthenticated && conversationId);

  const result = useCursorPaginated<DirectMessage, { conversationId: string }>({
    key,
    fetcher,
    params,
    paginationKind: "cursor",
    enabled,
  });

  // Backend returns newest-first for cursor pagination; reverse for chat display.
  const messages = useMemo(
    () => [...result.items].reverse(),
    [result.items],
  );

  return {
    messages,
    isLoading: isAuthenticated && Boolean(conversationId) ? result.isLoading : false,
    isLoadingOlder: result.isLoadingMore,
    hasOlder: result.hasMore,
    loadOlder: result.loadMore,
    error: result.error,
    refresh: result.refresh,
  };
}
