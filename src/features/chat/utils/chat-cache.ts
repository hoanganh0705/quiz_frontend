import { CHAT_KEYS } from "@/features/chat/query-keys";
import { CHAT_PREVIEW_MAX_LENGTH } from "@/features/chat/types";

import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type {
  ChatConversationsPage,
  ConversationSummary,
  DirectMessage,
} from "@/features/chat/types";

interface PendingInvalidation {
  conversations: boolean;
  unreadCount: boolean;
  timer: ReturnType<typeof setTimeout> | null;
}

const DEFAULT_INVALIDATION_DEBOUNCE_MS = 500;
const pendingByClient = new WeakMap<QueryClient, PendingInvalidation>();

function toMessagePreview(content: string): string {
  const trimmed = content.trim();
  if (trimmed.length <= CHAT_PREVIEW_MAX_LENGTH) return trimmed;
  return `${trimmed.slice(0, CHAT_PREVIEW_MAX_LENGTH - 1)}…`;
}

/**
 * Updates cached conversation lists in-place when a message is sent or
 * received, avoiding a full `GET /chat/conversations` refetch on every frame.
 *
 * Returns `true` if the conversation was found in at least one cached list.
 */
export function applyMessageToConversationsCache(
  queryClient: QueryClient,
  message: DirectMessage,
  options: { readonly incrementUnread: boolean },
): boolean {
  let foundInAnyCache = false;

  queryClient.setQueriesData<InfiniteData<ChatConversationsPage>>(
    { queryKey: CHAT_KEYS.conversations() },
    (prev) => {
      if (!prev || prev.pages.length === 0) return prev;

      let matched: ConversationSummary | null = null;
      const strippedPages = prev.pages.map((page) => {
        const remaining: ConversationSummary[] = [];
        for (const item of page.items) {
          if (item.conversationId === message.conversationId) {
            matched = item;
          } else {
            remaining.push(item);
          }
        }
        return { ...page, items: remaining };
      });

      if (!matched) return prev;
      foundInAnyCache = true;

      const existing: ConversationSummary = matched;
      const updated: ConversationSummary = {
        ...existing,
        lastMessageId: message.messageId,
        lastMessagePreview: message.deletedAt
          ? null
          : toMessagePreview(message.content),
        lastMessageAt: message.createdAt,
        updatedAt: message.createdAt,
        unreadCount: options.incrementUnread
          ? existing.unreadCount + 1
          : existing.unreadCount,
      };

      const [firstPage, ...restPages] = strippedPages;
      return {
        ...prev,
        pages: [
          { ...firstPage, items: [updated, ...firstPage.items] },
          ...restPages,
        ],
      };
    },
  );

  return foundInAnyCache;
}

/**
 * Clears a conversation's local unread badge in-place after marking it read.
 */
export function clearConversationUnreadInCache(
  queryClient: QueryClient,
  conversationId: string,
): void {
  queryClient.setQueriesData<InfiniteData<ChatConversationsPage>>(
    { queryKey: CHAT_KEYS.conversations() },
    (prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pages: prev.pages.map((page) => ({
          ...page,
          items: page.items.map((item) =>
            item.conversationId === conversationId && item.unreadCount !== 0
              ? { ...item, unreadCount: 0 }
              : item,
          ),
        })),
      };
    },
  );
}

/**
 * Coalesces bursts of `conversations` / `unreadCount` invalidations across all
 * chat hooks so rapid message or read events never trigger a 429 request storm.
 */
export function scheduleChatInvalidation(
  queryClient: QueryClient,
  targets: { readonly conversations?: boolean; readonly unreadCount?: boolean },
  delayMs = DEFAULT_INVALIDATION_DEBOUNCE_MS,
): void {
  if (!targets.conversations && !targets.unreadCount) return;

  let entry = pendingByClient.get(queryClient);
  if (!entry) {
    entry = { conversations: false, unreadCount: false, timer: null };
    pendingByClient.set(queryClient, entry);
  }

  if (targets.conversations) entry.conversations = true;
  if (targets.unreadCount) entry.unreadCount = true;

  if (entry.timer !== null) {
    clearTimeout(entry.timer);
  }

  entry.timer = setTimeout(() => {
    const current = pendingByClient.get(queryClient);
    if (!current) return;
    const shouldInvalidateConversations = current.conversations;
    const shouldInvalidateUnread = current.unreadCount;
    current.conversations = false;
    current.unreadCount = false;
    current.timer = null;

    if (shouldInvalidateConversations) {
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.conversations(),
      });
    }
    if (shouldInvalidateUnread) {
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.unreadCount(),
      });
    }
  }, delayMs);
}
