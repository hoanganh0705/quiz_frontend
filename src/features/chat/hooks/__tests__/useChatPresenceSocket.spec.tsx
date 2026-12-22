import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useChatPresenceSocket } from "@/features/chat/hooks/useChatPresenceSocket";
import { CHAT_KEYS } from "@/features/chat/query-keys";
import { CHAT_WS_EVENTS, CHAT_WS_NAMESPACE } from "@/features/chat/types";

import type { ReactNode } from "react";

let mockIsAuthenticated = true;
const mockCurrentUser = { userId: "user-1" };
const mockDisconnect = vi.fn();
const mockUseSocket = vi.fn();
const eventHandlers = new Map<string, (payload: unknown) => void>();

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => ({ isAuthenticated: mockIsAuthenticated }),
}));

vi.mock("@/features/users/store/user-store", () => ({
  useUser: () => mockCurrentUser,
}));

vi.mock("@/lib/realtime/useSocket", () => ({
  useSocket: (...args: unknown[]) => mockUseSocket(...args),
}));

vi.mock("@/lib/realtime/useRealtimeEvent", () => ({
  useRealtimeEvent: (
    _socket: unknown,
    event: string | null,
    handler: (payload: unknown) => void,
  ) => {
    if (event) {
      eventHandlers.set(event, handler);
    }
  },
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useChatPresenceSocket", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.useFakeTimers();
    mockIsAuthenticated = true;
    mockDisconnect.mockReset();
    mockUseSocket.mockReset();
    eventHandlers.clear();
    mockUseSocket.mockReturnValue({
      socket: { connected: true },
      connectionState: "connected",
      disconnect: mockDisconnect,
    });
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("connects to the /chat namespace when authenticated", () => {
    renderHook(() => useChatPresenceSocket(), {
      wrapper: createWrapper(queryClient),
    });

    expect(mockUseSocket).toHaveBeenCalledWith(CHAT_WS_NAMESPACE, {
      enabled: true,
      autoConnect: true,
    });
    expect(mockDisconnect).not.toHaveBeenCalled();
  });

  it("disconnects the /chat socket when authentication is lost", () => {
    const { rerender } = renderHook(() => useChatPresenceSocket(), {
      wrapper: createWrapper(queryClient),
    });

    expect(mockDisconnect).not.toHaveBeenCalled();

    mockIsAuthenticated = false;
    rerender();

    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  it("does not invalidate unreadCount or conversations when sending own messages", () => {
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    renderHook(() => useChatPresenceSocket(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      for (let i = 0; i < 10; i++) {
        eventHandlers.get(CHAT_WS_EVENTS.MESSAGE)?.({
          conversationId: "conv-1",
          message: { senderId: "user-1", messageId: `msg-${i}` },
        });
      }
      vi.advanceTimersByTime(1_000);
    });

    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it("coalesces bursts of incoming peer messages into a single debounced invalidation", () => {
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    renderHook(() => useChatPresenceSocket(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      for (let i = 0; i < 5; i++) {
        eventHandlers.get(CHAT_WS_EVENTS.MESSAGE)?.({
          conversationId: "conv-1",
          message: { senderId: "user-2", messageId: `msg-${i}` },
        });
      }
    });

    expect(invalidateSpy).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(invalidateSpy).toHaveBeenCalledTimes(2);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: CHAT_KEYS.conversations(),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: CHAT_KEYS.unreadCount(),
    });
  });

  it("ignores peer read events and only invalidates on own read events", () => {
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    renderHook(() => useChatPresenceSocket(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      eventHandlers.get(CHAT_WS_EVENTS.READ)?.({
        conversationId: "conv-1",
        readerId: "user-2",
        readAt: "2026-12-14T10:00:00.000Z",
      });
      vi.advanceTimersByTime(1_000);
    });

    expect(invalidateSpy).not.toHaveBeenCalled();

    act(() => {
      eventHandlers.get(CHAT_WS_EVENTS.READ)?.({
        conversationId: "conv-1",
        readerId: "user-1",
        readAt: "2026-12-14T10:00:05.000Z",
      });
      vi.advanceTimersByTime(600);
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: CHAT_KEYS.unreadCount(),
    });
  });
});
