import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EMPTY_CHAT_MESSAGES_PAGE } from "@/lib/api/chat/chat.api";

import { useChatSocket } from "@/features/chat/hooks/useChatSocket";
import { CHAT_KEYS } from "@/features/chat/query-keys";
import { CHAT_WS_EVENTS } from "@/features/chat/types";

import type { InfiniteData } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { ChatMessagesPage } from "@/features/chat/types";

const eventHandlers = new Map<string, (payload: unknown) => void>();
const mockSocketEmit = vi.fn();

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => ({ isAuthenticated: true }),
}));

vi.mock("@/lib/realtime/useSocket", () => ({
  useSocket: () => ({
    socket: { emit: mockSocketEmit },
    connectionState: "connected",
  }),
}));

vi.mock("@/lib/realtime/useRealtimeEvent", () => ({
  useRealtimeEvent: (
    _socket: unknown,
    event: string,
    handler: (payload: unknown) => void,
  ) => {
    eventHandlers.set(event, handler);
  },
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useChatSocket", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.useFakeTimers();
    eventHandlers.clear();
    mockSocketEmit.mockReset();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData<InfiniteData<ChatMessagesPage>>(
      CHAT_KEYS.messages("conv-1"),
      {
        pages: [EMPTY_CHAT_MESSAGES_PAGE],
        pageParams: [null],
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("appends incoming chat:message to cache and triggers active-thread read callback", () => {
    const onActive = vi.fn();
    renderHook(
      () =>
        useChatSocket({
          activeConversationId: "conv-1",
          currentUserId: "user-1",
          onActiveConversationMessage: onActive,
        }),
      { wrapper: createWrapper(queryClient) },
    );

    const handler = eventHandlers.get(CHAT_WS_EVENTS.MESSAGE);
    expect(handler).toBeDefined();

    act(() => {
      handler?.({
        conversationId: "conv-1",
        message: {
          messageId: "msg-1",
          conversationId: "conv-1",
          senderId: "user-2",
          clientMessageId: null,
          content: "Live hello!",
          deletedAt: null,
          createdAt: "2026-12-01T10:00:00.000Z",
        },
      });
    });

    const cached = queryClient.getQueryData<InfiniteData<ChatMessagesPage>>(
      CHAT_KEYS.messages("conv-1"),
    );
    expect(cached?.pages[0]?.items).toHaveLength(1);
    expect(cached?.pages[0]?.items[0]?.content).toBe("Live hello!");
    expect(onActive).toHaveBeenCalledWith("conv-1");
  });

  it("tracks typing state and auto-clears after 4 seconds", () => {
    const { result } = renderHook(
      () =>
        useChatSocket({
          activeConversationId: "conv-1",
          currentUserId: "user-1",
        }),
      { wrapper: createWrapper(queryClient) },
    );

    const typingHandler = eventHandlers.get(CHAT_WS_EVENTS.TYPING);

    act(() => {
      typingHandler?.({
        conversationId: "conv-1",
        userId: "user-2",
        isTyping: true,
      });
    });

    expect(result.current.isPeerTyping("conv-1")).toBe(true);

    act(() => {
      vi.advanceTimersByTime(4_100);
    });

    expect(result.current.isPeerTyping("conv-1")).toBe(false);
  });

  it("updates onlineUserIds on chat:presence events", () => {
    const { result } = renderHook(
      () =>
        useChatSocket({
          activeConversationId: null,
          currentUserId: "user-1",
        }),
      { wrapper: createWrapper(queryClient) },
    );

    const presenceHandler = eventHandlers.get(CHAT_WS_EVENTS.PRESENCE);

    act(() => {
      presenceHandler?.({ userId: "user-2", online: true });
    });
    expect(result.current.onlineUserIds.has("user-2")).toBe(true);

    act(() => {
      presenceHandler?.({ userId: "user-2", online: false });
    });
    expect(result.current.onlineUserIds.has("user-2")).toBe(false);
  });
});
