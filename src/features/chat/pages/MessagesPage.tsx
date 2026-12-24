"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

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
  useToggleReaction,
} from "@/features/chat/hooks";
import { useUser } from "@/features/users/store/user-store";

import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

import type { DirectMessage } from "@/features/chat/types";

export function MessagesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const lastConversationsErrorRef = useRef<unknown>(null);
  const lastMessagesErrorRef = useRef<unknown>(null);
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
    error: conversationsError,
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
    error: messagesError,
  } = useMessages(activeConversationId);

  useEffect(() => {
    if (!conversationsError) {
      lastConversationsErrorRef.current = null;
      return;
    }
    if (lastConversationsErrorRef.current === conversationsError) return;
    lastConversationsErrorRef.current = conversationsError;
    pushErrorToast(toast, conversationsError, "Couldn't load conversations");
  }, [conversationsError, toast]);

  useEffect(() => {
    if (!messagesError) {
      lastMessagesErrorRef.current = null;
      return;
    }
    if (lastMessagesErrorRef.current === messagesError) return;
    lastMessagesErrorRef.current = messagesError;
    pushErrorToast(toast, messagesError, "Couldn't load messages");
  }, [messagesError, toast]);

  const { send } = useSendMessage();
  const { markRead } = useMarkConversationRead();
  const { deleteMessage } = useDeleteMessage();
  const { toggleReaction } = useToggleReaction();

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
      if (conversationId === activeConversationId) return;
      router.replace(`/messages?c=${conversationId}`);
    },
    [activeConversationId, router],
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
            pushErrorToast(toast, err, "Message failed to send");
          },
        },
      );
    },
    [activeConversationId, currentUserId, send, toast],
  );

  const handleRetryMessage = useCallback(
    (message: DirectMessage) => {
      if (!activeConversationId || !currentUserId) return;
      send(
        {
          conversationId: activeConversationId,
          content: message.content,
          senderId: currentUserId,
          clientMessageId: message.clientMessageId ?? undefined,
        },
        {
          onError: (err) => {
            pushErrorToast(toast, err, "Message failed to send");
          },
        },
      );
    },
    [activeConversationId, currentUserId, send, toast],
  );

  const handleDeleteMessage = useCallback(
    (messageId: string) => {
      if (!activeConversationId) return;
      deleteMessage(
        { conversationId: activeConversationId, messageId },
        {
          onError: (err) => {
            pushErrorToast(toast, err, "Couldn't delete message");
          },
        },
      );
    },
    [activeConversationId, deleteMessage, toast],
  );

  const handleToggleReaction = useCallback(
    (messageId: string, emoji: string) => {
      if (!activeConversationId || !currentUserId) return;
      toggleReaction(
        {
          conversationId: activeConversationId,
          messageId,
          emoji,
          userId: currentUserId,
        },
        {
          onError: (err) => {
            pushErrorToast(toast, err, "Couldn't update reaction");
          },
        },
      );
    },
    [activeConversationId, currentUserId, toggleReaction, toast],
  );

  const hasActiveThread = Boolean(activeConversationId);

  return (
    <div className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}>
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          Messages
        </h1>
      </header>

      <div className="grid h-[calc(100vh-14rem)] min-h-[30rem] overflow-hidden rounded-2xl border-2 border-border bg-card brutal-shadow-md lg:grid-cols-[340px_1fr]">
        <aside
          aria-label="Conversation list"
          className={cn(
            "h-full overflow-hidden border-border lg:block lg:border-r-2",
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
            isPeerTyping={isPeerTyping}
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
            currentUserAvatarUrl={currentUser?.avatarUrl ?? null}
            currentUserLabel={
              currentUser?.displayName?.trim() ||
              currentUser?.username ||
              "You"
            }
            messages={messages}
            isLoading={isLoadingMessages}
            isLoadingOlder={isLoadingOlder}
            hasOlder={hasOlder}
            onLoadOlder={loadOlder}
            onSend={handleSend}
            onToggleReaction={handleToggleReaction}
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
