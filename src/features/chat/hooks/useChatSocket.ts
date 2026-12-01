"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { useRealtimeEvent } from "@/lib/realtime/useRealtimeEvent";
import { useSocket } from "@/lib/realtime/useSocket";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { CHAT_KEYS } from "@/features/chat/query-keys";
import { CHAT_WS_EVENTS, CHAT_WS_NAMESPACE } from "@/features/chat/types";

import type { InfiniteData } from "@tanstack/react-query";
import type {
  ChatConversationsPage,
  ChatMessageDeletedEventPayload,
  ChatMessageEventPayload,
  ChatMessagesPage,
  ChatPresenceEventPayload,
  ChatReadEventPayload,
  ChatTypingEventPayload,
  DirectMessage,
} from "@/features/chat/types";

const TYPING_TIMEOUT_MS = 4_000;
const TYPING_EMIT_THROTTLE_MS = 1_500;

export interface UseChatSocketOptions {
  readonly activeConversationId: string | null;
  readonly currentUserId: string | null;
  readonly onActiveConversationMessage?: (conversationId: string) => void;
}

export interface UseChatSocketResult {
  readonly onlineUserIds: ReadonlySet<string>;
  readonly isPeerTyping: (conversationId: string | null) => boolean;
  readonly emitTyping: (conversationId: string, isTyping: boolean) => void;
}

function appendOrReplaceMessage(
  data: InfiniteData<ChatMessagesPage> | undefined,
  incoming: DirectMessage,
): InfiniteData<ChatMessagesPage> | undefined {
  if (!data || data.pages.length === 0) return data;

  const firstPage = data.pages[0];
  const matchIdx = firstPage.items.findIndex(
    (item) =>
      item.messageId === incoming.messageId ||
      (incoming.clientMessageId !== null &&
        item.clientMessageId === incoming.clientMessageId),
  );

  const nextItems =
    matchIdx >= 0
      ? firstPage.items.map((item, idx) => (idx === matchIdx ? incoming : item))
      : [incoming, ...firstPage.items];

  return {
    ...data,
    pages: [{ ...firstPage, items: nextItems }, ...data.pages.slice(1)],
  };
}

export function useChatSocket({
  activeConversationId,
  currentUserId,
  onActiveConversationMessage,
}: UseChatSocketOptions): UseChatSocketResult {
  const { isAuthenticated } = useAuthSession();
  const queryClient = useQueryClient();

  const { socket, connectionState } = useSocket(CHAT_WS_NAMESPACE, {
    enabled: isAuthenticated,
    autoConnect: isAuthenticated,
  });

  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [typingMap, setTypingMap] = useState<Record<string, boolean>>({});
  const typingTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const lastTypingEmitRef = useRef<{
    conversationId: string;
    isTyping: boolean;
    at: number;
  } | null>(null);

  useEffect(() => {
    const timers = typingTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (!socket || connectionState !== "connected") return;
    socket.emit(
      "chat:presence_sync",
      {},
      (response?: { onlineUserIds?: string[] }) => {
        if (Array.isArray(response?.onlineUserIds)) {
          setOnlineUserIds(new Set(response.onlineUserIds));
        }
      },
    );
  }, [socket, connectionState]);

  const handleMessage = useCallback(
    (payload: ChatMessageEventPayload) => {
      const normalized: DirectMessage = {
        ...payload.message,
        id: payload.message.messageId,
        deliveryState: "sent",
      };

      queryClient.setQueryData<InfiniteData<ChatMessagesPage>>(
        CHAT_KEYS.messages(payload.conversationId),
        (prev) => appendOrReplaceMessage(prev, normalized),
      );

      if (
        payload.conversationId === activeConversationId &&
        payload.message.senderId !== currentUserId
      ) {
        onActiveConversationMessage?.(payload.conversationId);
      }

      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.conversations(),
      });
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.unreadCount(),
      });
    },
    [
      activeConversationId,
      currentUserId,
      onActiveConversationMessage,
      queryClient,
    ],
  );

  const handleRead = useCallback(
    (payload: ChatReadEventPayload) => {
      if (payload.readerId === currentUserId) {
        void queryClient.invalidateQueries({
          queryKey: CHAT_KEYS.unreadCount(),
        });
        return;
      }

      queryClient.setQueriesData<InfiniteData<ChatConversationsPage>>(
        { queryKey: CHAT_KEYS.conversations() },
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.conversationId === payload.conversationId
                  ? { ...item, peerLastReadAt: payload.readAt }
                  : item,
              ),
            })),
          };
        },
      );
    },
    [currentUserId, queryClient],
  );

  const handleDeleted = useCallback(
    (payload: ChatMessageDeletedEventPayload) => {
      queryClient.setQueryData<InfiniteData<ChatMessagesPage>>(
        CHAT_KEYS.messages(payload.conversationId),
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.messageId === payload.messageId
                  ? { ...item, content: "", deletedAt: payload.deletedAt }
                  : item,
              ),
            })),
          };
        },
      );
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.conversations(),
      });
    },
    [queryClient],
  );

  const handleTyping = useCallback(
    (payload: ChatTypingEventPayload) => {
      if (payload.userId === currentUserId) return;

      const existing = typingTimersRef.current.get(payload.conversationId);
      if (existing) {
        clearTimeout(existing);
        typingTimersRef.current.delete(payload.conversationId);
      }

      setTypingMap((prev) => ({
        ...prev,
        [payload.conversationId]: payload.isTyping,
      }));

      if (payload.isTyping) {
        const timer = setTimeout(() => {
          typingTimersRef.current.delete(payload.conversationId);
          setTypingMap((prev) => ({
            ...prev,
            [payload.conversationId]: false,
          }));
        }, TYPING_TIMEOUT_MS);
        typingTimersRef.current.set(payload.conversationId, timer);
      }
    },
    [currentUserId],
  );

  const handlePresence = useCallback((payload: ChatPresenceEventPayload) => {
    setOnlineUserIds((prev) => {
      const next = new Set(prev);
      if (payload.online) {
        next.add(payload.userId);
      } else {
        next.delete(payload.userId);
      }
      return next;
    });
  }, []);

  useRealtimeEvent(socket, CHAT_WS_EVENTS.MESSAGE, (raw) => {
    if (raw && typeof raw === "object") {
      handleMessage(raw as ChatMessageEventPayload);
    }
  });
  useRealtimeEvent(socket, CHAT_WS_EVENTS.READ, (raw) => {
    if (raw && typeof raw === "object") {
      handleRead(raw as ChatReadEventPayload);
    }
  });
  useRealtimeEvent(socket, CHAT_WS_EVENTS.MESSAGE_DELETED, (raw) => {
    if (raw && typeof raw === "object") {
      handleDeleted(raw as ChatMessageDeletedEventPayload);
    }
  });
  useRealtimeEvent(socket, CHAT_WS_EVENTS.TYPING, (raw) => {
    if (raw && typeof raw === "object") {
      handleTyping(raw as ChatTypingEventPayload);
    }
  });
  useRealtimeEvent(socket, CHAT_WS_EVENTS.PRESENCE, (raw) => {
    if (raw && typeof raw === "object") {
      handlePresence(raw as ChatPresenceEventPayload);
    }
  });

  const emitTyping = useCallback(
    (conversationId: string, isTyping: boolean) => {
      if (!socket || connectionState !== "connected") return;
      const now = Date.now();
      const prev = lastTypingEmitRef.current;
      if (
        prev &&
        prev.conversationId === conversationId &&
        prev.isTyping === isTyping &&
        now - prev.at < TYPING_EMIT_THROTTLE_MS
      ) {
        return;
      }
      lastTypingEmitRef.current = { conversationId, isTyping, at: now };
      socket.emit(CHAT_WS_EVENTS.TYPING, { conversationId, isTyping });
    },
    [socket, connectionState],
  );

  const isPeerTyping = useCallback(
    (conversationId: string | null): boolean =>
      conversationId ? Boolean(typingMap[conversationId]) : false,
    [typingMap],
  );

  return {
    onlineUserIds,
    isPeerTyping,
    emitTyping,
  };
}
