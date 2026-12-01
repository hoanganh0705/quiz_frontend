"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { DEFAULT_TOAST_DURATION_MS, useToast } from "@/providers/ToastProvider";

import {
  ConversationList,
  MessageThread,
} from "@/features/chat/components";
import {
  useChatSocket,
  useConversations,
  useDeleteMessage,
  useMarkConversationRead,
  useMessages,
  useSendMessage,
} from "@/features/chat/hooks";
import { useUser } from "@/features/users/store/user-store";

import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

import type { DirectMessage } from "@/features/chat/types";

export function MessagesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { push } = useToast();
  const currentUser = useUser();
  const currentUserId = currentUser?.userId ?? null;

  const [search, setSearch] = useState("");
  const { debouncedValue: debouncedSearch } = useDebouncedValue(search, 250);
  const activeConversationId = searchParams.get("c");

  const {
    conversations,
    isLoading: isLoadingConversations,
    isLoadingMore: isLoadingMoreConversations,
    hasMore: hasMoreConversations,
    loadMore: loadMoreConversations,
  } = useConversations(debouncedSearch);

  const activeConversation = useMemo(
    () =>
      conversations.find(
        (item) => item.conversationId === activeConversationId,
      ) ?? null,
    [conversations, activeConversationId],
  );

  const {
    messages,
    isLoading: isLoadingMessages,
    isLoadingOlder,
    hasOlder,
    loadOlder,
  } = useMessages(activeConversationId);

  const { send } = useSendMessage();
  const { markRead } = useMarkConversationRead();
  const { deleteMessage } = useDeleteMessage();

  const handleActiveIncomingMessage = useCallback(
    (conversationId: string) => {
      markRead(conversationId);
    },
    [markRead],
  );

  const { onlineUserIds, isPeerTyping, emitTyping } = useChatSocket({
    activeConversationId,
    currentUserId,
    onActiveConversationMessage: handleActiveIncomingMessage,
  });

  const handleTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!activeConversationId) return;
      emitTyping(activeConversationId, isTyping);
    },
    [activeConversationId, emitTyping],
  );

  useEffect(() => {
    if (!activeConversationId) return;
    if (activeConversation && activeConversation.unreadCount > 0) {
      markRead(activeConversationId);
    }
  }, [activeConversationId, activeConversation, markRead]);

  const handleSelectConversation = useCallback(
    (conversationId: string) => {
      router.replace(`/messages?c=${conversationId}`);
    },
    [router],
  );

  const handleBackMobile = useCallback(() => {
    router.replace("/messages");
  }, [router]);

  const handleSend = useCallback(
    (content: string) => {
      if (!activeConversationId || !currentUserId) return;
      send(
        {
          conversationId: activeConversationId,
          content,
          senderId: currentUserId,
        },
        {
          onError: (err) => {
            push({
              title: "Message failed to send",
              body: err.message,
              durationMs: DEFAULT_TOAST_DURATION_MS,
            });
          },
        },
      );
    },
    [activeConversationId, currentUserId, send, push],
  );

  const handleRetryMessage = useCallback(
    (message: DirectMessage) => {
      if (!activeConversationId || !currentUserId) return;
      send({
        conversationId: activeConversationId,
        content: message.content,
        senderId: currentUserId,
        clientMessageId: message.clientMessageId ?? undefined,
      });
    },
    [activeConversationId, currentUserId, send],
  );

  const handleDeleteMessage = useCallback(
    (messageId: string) => {
      if (!activeConversationId) return;
      deleteMessage(
        { conversationId: activeConversationId, messageId },
        {
          onError: (err) => {
            push({
              title: "Could not delete message",
              body: err.message,
              durationMs: DEFAULT_TOAST_DURATION_MS,
            });
          },
        },
      );
    },
    [activeConversationId, deleteMessage, push],
  );

  const hasActiveThread = Boolean(activeConversationId);

  return (
    <div className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}>
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          Messages
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Private 1-on-1 conversations with your friends.
        </p>
      </header>

      <div className="grid h-[calc(100vh-14rem)] min-h-[30rem] overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[320px_1fr]">
        <aside
          aria-label="Conversation list"
          className={cn(
            "h-full overflow-hidden border-border lg:block lg:border-r",
            hasActiveThread ? "hidden" : "block",
          )}
        >
          <ConversationList
            conversations={conversations}
            activeConversationId={activeConversationId}
            search={search}
            onSearchChange={setSearch}
            onSelectConversation={handleSelectConversation}
            isLoading={isLoadingConversations}
            isLoadingMore={isLoadingMoreConversations}
            hasMore={hasMoreConversations}
            onLoadMore={loadMoreConversations}
            onlineUserIds={onlineUserIds}
          />
        </aside>

        <section
          aria-label="Active conversation"
          className={cn(
            "h-full overflow-hidden lg:block",
            hasActiveThread ? "block" : "hidden",
          )}
        >
          <MessageThread
            conversation={activeConversation}
            currentUserId={currentUserId}
            messages={messages}
            isLoading={isLoadingMessages}
            isLoadingOlder={isLoadingOlder}
            hasOlder={hasOlder}
            onLoadOlder={loadOlder}
            onSend={handleSend}
            onDeleteMessage={handleDeleteMessage}
            onRetryMessage={handleRetryMessage}
            onBackMobile={handleBackMobile}
            onTypingChange={handleTypingChange}
            isPeerOnline={
              activeConversation
                ? onlineUserIds.has(activeConversation.peer.userId)
                : false
            }
            isPeerTyping={isPeerTyping(activeConversationId)}
          />
        </section>
      </div>
    </div>
  );
}
