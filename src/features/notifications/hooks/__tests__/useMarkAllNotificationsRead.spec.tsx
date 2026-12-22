import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, isApiError } from "@/lib/api";

import { useMarkAllNotificationsRead } from "@/features/notifications/hooks/useMarkAllNotificationsRead";
import { NOTIFICATION_CACHE_KEYS } from "@/features/notifications/types/notification.types";

import type { ReactNode } from "react";

let activeQueryClient: QueryClient;

const mockMarkAllNotificationsRead = vi.fn();

vi.mock("@/providers/QueryProvider", () => ({
  getQueryClient: () => activeQueryClient,
}));

vi.mock("@/features/notifications/services/notifications.service", () => ({
  markAllNotificationsRead: (...args: unknown[]) =>
    mockMarkAllNotificationsRead(...args),
}));

function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useMarkAllNotificationsRead", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    activeQueryClient = createTestQueryClient();
  });

  afterEach(() => {
    cleanup();
    activeQueryClient.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("starts in idle state with no error", () => {
    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: createWrapper(activeQueryClient),
    });

    expect(result.current.state).toBe("idle");
    expect(result.current.error).toBeNull();
  });

  it("calls markAllNotificationsRead and invalidates list and unread count queries", async () => {
    mockMarkAllNotificationsRead.mockResolvedValueOnce(undefined);

    const listKey = NOTIFICATION_CACHE_KEYS.list({});
    const unreadKey = NOTIFICATION_CACHE_KEYS.unreadCount();
    activeQueryClient.setQueryData(listKey, {
      items: [],
      nextCursor: null,
      hasNextPage: false,
      limit: 20,
    });
    activeQueryClient.setQueryData(unreadKey, { unreadCount: 5 });

    const invalidateSpy = vi.spyOn(activeQueryClient, "invalidateQueries");

    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: createWrapper(activeQueryClient),
    });

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(mockMarkAllNotificationsRead).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe("success");
    expect(result.current.error).toBeNull();

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["notifications", "list"],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: NOTIFICATION_CACHE_KEYS.unreadCount(),
    });
    expect(activeQueryClient.getQueryState(listKey)?.isInvalidated).toBe(true);
    expect(activeQueryClient.getQueryState(unreadKey)?.isInvalidated).toBe(
      true,
    );
  });

  it("returns to idle 1 second after succeeding", async () => {
    vi.useFakeTimers();
    mockMarkAllNotificationsRead.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: createWrapper(activeQueryClient),
    });

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(result.current.state).toBe("success");

    await act(async () => {
      vi.advanceTimersByTime(1_000);
    });

    expect(result.current.state).toBe("idle");
  });

  it("prevents concurrent double-clicks while a request is in flight", async () => {
    let resolveRequest: (() => void) | undefined;
    mockMarkAllNotificationsRead.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveRequest = resolve;
        }),
    );

    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: createWrapper(activeQueryClient),
    });

    let firstCall: Promise<void>;
    act(() => {
      firstCall = result.current.markAllRead();
    });

    expect(result.current.state).toBe("pending");

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(mockMarkAllNotificationsRead).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest?.();
      await firstCall!;
    });

    expect(result.current.state).toBe("success");
    expect(mockMarkAllNotificationsRead).toHaveBeenCalledTimes(1);
  });

  it("handles ApiError cleanly and invalidates only notification list queries on failure", async () => {
    const apiError = ApiError.fromInput({
      status: 500,
      code: "GLOBAL_INTERNAL_ERROR",
      message: "Failed to mark notifications read",
    });
    mockMarkAllNotificationsRead.mockRejectedValueOnce(apiError);

    const invalidateSpy = vi.spyOn(activeQueryClient, "invalidateQueries");

    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: createWrapper(activeQueryClient),
    });

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(result.current.state).toBe("error");
    expect(result.current.error).not.toBeNull();
    expect(isApiError(result.current.error)).toBe(true);
    expect(result.current.error?.code).toBe("GLOBAL_INTERNAL_ERROR");

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["notifications", "list"],
    });
    expect(invalidateSpy).not.toHaveBeenCalledWith({
      queryKey: NOTIFICATION_CACHE_KEYS.unreadCount(),
    });
  });

  it("coerces unexpected non-ApiError failures into ApiError and allows retry", async () => {
    mockMarkAllNotificationsRead
      .mockRejectedValueOnce(new Error("Network offline"))
      .mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: createWrapper(activeQueryClient),
    });

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(result.current.state).toBe("error");
    expect(isApiError(result.current.error)).toBe(true);

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(mockMarkAllNotificationsRead).toHaveBeenCalledTimes(2);
    expect(result.current.state).toBe("success");
    expect(result.current.error).toBeNull();
  });

  it("resets error state back to idle via reset()", async () => {
    mockMarkAllNotificationsRead.mockRejectedValueOnce(
      ApiError.fromInput({
        status: 401,
        code: "GLOBAL_UNAUTHENTICATED",
        message: "Authentication required",
      }),
    );

    const { result } = renderHook(() => useMarkAllNotificationsRead(), {
      wrapper: createWrapper(activeQueryClient),
    });

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(result.current.state).toBe("error");
    expect(result.current.error?.code).toBe("GLOBAL_UNAUTHENTICATED");

    act(() => {
      result.current.reset();
    });

    expect(result.current.state).toBe("idle");
    expect(result.current.error).toBeNull();
  });
});
