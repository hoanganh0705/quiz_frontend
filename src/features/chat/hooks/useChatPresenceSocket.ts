"use client";

import { useCallback, useEffect } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { useRealtimeEvent } from "@/lib/realtime/useRealtimeEvent";
import { useSocket } from "@/lib/realtime/useSocket";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { CHAT_WS_EVENTS, CHAT_WS_NAMESPACE } from "@/features/chat/types";
import { scheduleChatInvalidation } from "@/features/chat/utils/chat-cache";
import { useUser } from "@/features/users/store/user-store";

import type {
  ChatMessageEventPayload,
  ChatReadEventPayload,
} from "@/features/chat/types";

/**
 * Maintains a tab-wide `/chat` WebSocket connection whenever the user is
 * authenticated so friends see them as online regardless of which route they
 * are viewing, and keeps the sidebar unread-message badge in sync in real time.
 */
export function useChatPresenceSocket(): void {
  const { isAuthenticated } = useAuthSession();
  const currentUserId = useUser()?.userId ?? null;
  const queryClient = useQueryClient();

  const { socket, disconnect } = useSocket(CHAT_WS_NAMESPACE, {
    enabled: isAuthenticated,
    autoConnect: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated && socket) {
      disconnect();
    }
  }, [disconnect, isAuthenticated, socket]);

  const handleMessage = useCallback(
    (raw: unknown) => {
      if (!raw || typeof raw !== "object") return;
      const payload = raw as ChatMessageEventPayload;
      // Own sent messages never increase the sender's unread count.
      if (currentUserId && payload.message?.senderId === currentUserId) {
        return;
      }
      scheduleChatInvalidation(queryClient, {
        unreadCount: true,
        conversations: true,
      });
    },
    [currentUserId, queryClient],
  );

  const handleRead = useCallback(
    (raw: unknown) => {
      if (!raw || typeof raw !== "object") return;
      const payload = raw as ChatReadEventPayload;
      // Only our own read events (e.g. from another tab) change our unread count.
      if (!currentUserId || payload.readerId !== currentUserId) {
        return;
      }
      scheduleChatInvalidation(queryClient, {
        unreadCount: true,
        conversations: true,
      });
    },
    [currentUserId, queryClient],
  );

  useRealtimeEvent(
    socket,
    isAuthenticated ? CHAT_WS_EVENTS.MESSAGE : null,
    handleMessage,
  );
  useRealtimeEvent(
    socket,
    isAuthenticated ? CHAT_WS_EVENTS.READ : null,
    handleRead,
  );
}
