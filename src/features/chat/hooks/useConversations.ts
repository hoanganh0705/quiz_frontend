"use client";

import { useMemo } from "react";

import { useCursorPaginated } from "@/lib/api";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { CHAT_KEYS } from "@/features/chat/query-keys";
import { listConversations } from "@/features/chat/services";

import type { ApiError } from "@/lib/api";
import type { CursorFetcherArgs } from "@/lib/api/use-cursor-paginated.types";
import type {
  ChatConversationsPage,
  ConversationSummary,
} from "@/features/chat/types";

export interface UseConversationsResult {
  readonly conversations: readonly ConversationSummary[];
  readonly isLoading: boolean;
  readonly isLoadingMore: boolean;
  readonly hasMore: boolean;
  readonly loadMore: () => void;
  readonly error: ApiError | null;
  readonly refresh: () => Promise<void>;
}

export function useConversations(search = ""): UseConversationsResult {
  const { isAuthenticated } = useAuthSession();
  const trimmedSearch = search.trim();

  const key = useMemo(
    () => CHAT_KEYS.conversationList(trimmedSearch),
    [trimmedSearch],
  );

  const params = useMemo(() => ({ search: trimmedSearch }), [trimmedSearch]);

  const fetcher = useMemo(
    () =>
      async ({
        cursor,
      }: CursorFetcherArgs<{ search: string }>): Promise<ChatConversationsPage> => {
        return listConversations({
          ...(cursor ? { cursor } : {}),
          ...(trimmedSearch.length > 0 ? { q: trimmedSearch } : {}),
        });
      },
    [trimmedSearch],
  );

  const result = useCursorPaginated<ConversationSummary, { search: string }>({
    key,
    fetcher,
    params,
    paginationKind: "cursor",
    enabled: isAuthenticated,
  });

  return {
    conversations: result.items,
    isLoading: isAuthenticated ? result.isLoading : false,
    isLoadingMore: result.isLoadingMore,
    hasMore: result.hasMore,
    loadMore: result.loadMore,
    error: result.error,
    refresh: result.refresh,
  };
}
