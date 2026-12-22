import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, isApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { useMarkNotificationRead } from "@/features/notifications/hooks/useMarkNotificationRead";
import { useMarkNotificationUnread } from "@/features/notifications/hooks/useMarkNotificationUnread";

const mockGetFeatureFlagValue = vi.fn();

const mockMarkNotificationRead = vi.fn();
const mockMarkNotificationUnread = vi.fn();
vi.mock("@/features/notifications/services/notifications.service", () => ({
  markNotificationRead: (...args: unknown[]) =>
    mockMarkNotificationRead(...args),
  markNotificationUnread: (...args: unknown[]) =>
    mockMarkNotificationUnread(...args),
}));

function makeApiError(status: number, code: string) {
  return new ApiError({
    isAxiosError: true,
    name: "AxiosError",
    message: `Mock ${status}: ${code}`,
    code,
    config: undefined,
    request: undefined,
    response: {
      status,
      data: {
        type: "about:blank",
        title: `Error ${status}`,
        status,
        code,
        extensions: {
          code,
        },
      },
    },
    toJSON: () => ({}),
  } as unknown as Parameters<typeof ApiError.fromAxios>[0]);
}

function TestProvider({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe("useMarkNotificationRead", () => {
  let invalidateQueriesSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    invalidateQueriesSpy = vi
      .spyOn(getQueryClient(), "invalidateQueries")
      .mockResolvedValue(undefined as never);
    mockGetFeatureFlagValue.mockReturnValue("live");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("initialization", () => {
    it("starts in idle state", () => {
      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });
      expect(result.current.state).toBe("idle");
      expect(result.current.error).toBeNull();
    });

    it.skip("marks read is a no-op when flag is placeholder", async () => {
      mockGetFeatureFlagValue.mockReturnValue("placeholder");

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(mockMarkNotificationRead).not.toHaveBeenCalled();
    });

    it("marks read is a no-op when notificationId is null", async () => {
      const { result } = renderHook(() => useMarkNotificationRead(null), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(mockMarkNotificationRead).not.toHaveBeenCalled();
    });
  });

  describe("success path", () => {
    it("transitions to success state and invalidates queries", async () => {
      mockMarkNotificationRead.mockResolvedValue(undefined);

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(result.current.state).toBe("success");
      expect(invalidateQueriesSpy).toHaveBeenCalled();
    });

    it("resets to idle after 1 second on success", async () => {
      vi.useFakeTimers();
      mockMarkNotificationRead.mockResolvedValue(undefined);

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(result.current.state).toBe("success");

      await act(async () => {
        vi.advanceTimersByTime(1100);
      });

      expect(result.current.state).toBe("idle");

      vi.useRealTimers();
    });

    it("forwards the notification id to the service", async () => {
      mockMarkNotificationRead.mockResolvedValue(undefined);

      const { result } = renderHook(
        () => useMarkNotificationRead("notification-42"),
        {
          wrapper: TestProvider,
        },
      );

      await act(async () => {
        await result.current.markRead();
      });

      expect(mockMarkNotificationRead).toHaveBeenCalledWith("notification-42");
    });
  });

  describe("error handling", () => {
    it("transitions to error state with NOTIFICATION_NOT_FOUND", async () => {
      mockMarkNotificationRead.mockRejectedValue(
        makeApiError(404, "NOTIFICATION_NOT_FOUND"),
      );

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(result.current.state).toBe("error");
      expect(result.current.error).not.toBeNull();
      expect(isApiError(result.current.error!)).toBe(true);
      expect(result.current.error?.code).toBe("NOTIFICATION_NOT_FOUND");
    });

    it("transitions to error with NOTIFICATION_FORBIDDEN", async () => {
      mockMarkNotificationRead.mockRejectedValue(
        makeApiError(403, "NOTIFICATION_FORBIDDEN"),
      );

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(result.current.error?.code).toBe("NOTIFICATION_FORBIDDEN");
    });

    it("transitions to error with GLOBAL_UNAUTHENTICATED", async () => {
      mockMarkNotificationRead.mockRejectedValue(
        makeApiError(401, "GLOBAL_UNAUTHENTICATED"),
      );

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(result.current.error?.code).toBe("GLOBAL_UNAUTHENTICATED");
    });

    it("wraps plain error into ApiError", async () => {
      mockMarkNotificationRead.mockRejectedValue(new Error("Network failure"));

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(result.current.state).toBe("error");
      expect(isApiError(result.current.error!)).toBe(true);
    });
  });

  describe("double-click guard", () => {
    it("allows only one mutation call when invoked twice in flight", async () => {
      let resolveMark: (value: unknown) => void;
      mockMarkNotificationRead.mockImplementationOnce(
        () =>
          new Promise<unknown>((resolve) => {
            resolveMark = resolve;
          }),
      );

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      const firstPromise = result.current.markRead();

      await act(async () => {
        await result.current.markRead();
      });

      resolveMark!(undefined);
      await firstPromise;

      expect(mockMarkNotificationRead).toHaveBeenCalledTimes(1);
    });
  });

  describe("no blind retry", () => {
    it("does not auto-retry after an error", async () => {
      mockMarkNotificationRead.mockRejectedValue(
        makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
      );

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(mockMarkNotificationRead).toHaveBeenCalledTimes(1);
    });
  });

  describe("reset", () => {
    it("clears error and returns to idle", async () => {
      mockMarkNotificationRead.mockRejectedValue(
        makeApiError(404, "NOTIFICATION_NOT_FOUND"),
      );

      const { result } = renderHook(() => useMarkNotificationRead("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markRead();
      });

      expect(result.current.state).toBe("error");

      act(() => {
        result.current.reset();
      });

      expect(result.current.state).toBe("idle");
      expect(result.current.error).toBeNull();
    });
  });
});

describe("useMarkNotificationUnread", () => {
  let invalidateQueriesSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    invalidateQueriesSpy = vi
      .spyOn(getQueryClient(), "invalidateQueries")
      .mockResolvedValue(undefined as never);
    mockGetFeatureFlagValue.mockReturnValue("live");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("initialization", () => {
    it("starts in idle state", () => {
      const { result } = renderHook(() => useMarkNotificationUnread("n1"), {
        wrapper: TestProvider,
      });
      expect(result.current.state).toBe("idle");
      expect(result.current.error).toBeNull();
    });

    it.skip("marks unread is a no-op when flag is placeholder", async () => {
      mockGetFeatureFlagValue.mockReturnValue("placeholder");

      const { result } = renderHook(() => useMarkNotificationUnread("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markUnread();
      });

      expect(mockMarkNotificationUnread).not.toHaveBeenCalled();
    });

    it("marks unread is a no-op when notificationId is null", async () => {
      const { result } = renderHook(() => useMarkNotificationUnread(null), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markUnread();
      });

      expect(mockMarkNotificationUnread).not.toHaveBeenCalled();
    });
  });

  describe("success path", () => {
    it("transitions to success state and invalidates queries", async () => {
      mockMarkNotificationUnread.mockResolvedValue(undefined);

      const { result } = renderHook(() => useMarkNotificationUnread("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markUnread();
      });

      expect(result.current.state).toBe("success");
      expect(invalidateQueriesSpy).toHaveBeenCalled();
    });

    it("forwards the notification id to the service", async () => {
      mockMarkNotificationUnread.mockResolvedValue(undefined);

      const { result } = renderHook(
        () => useMarkNotificationUnread("notification-99"),
        {
          wrapper: TestProvider,
        },
      );

      await act(async () => {
        await result.current.markUnread();
      });

      expect(mockMarkNotificationUnread).toHaveBeenCalledWith(
        "notification-99",
      );
    });
  });

  describe("error handling", () => {
    it("transitions to error with NOTIFICATION_NOT_FOUND", async () => {
      mockMarkNotificationUnread.mockRejectedValue(
        makeApiError(404, "NOTIFICATION_NOT_FOUND"),
      );

      const { result } = renderHook(() => useMarkNotificationUnread("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markUnread();
      });

      expect(result.current.state).toBe("error");
      expect(result.current.error?.code).toBe("NOTIFICATION_NOT_FOUND");
      expect(isApiError(result.current.error!)).toBe(true);
    });

    it("transitions to error with GLOBAL_UNAUTHENTICATED", async () => {
      mockMarkNotificationUnread.mockRejectedValue(
        makeApiError(401, "GLOBAL_UNAUTHENTICATED"),
      );

      const { result } = renderHook(() => useMarkNotificationUnread("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markUnread();
      });

      expect(result.current.error?.code).toBe("GLOBAL_UNAUTHENTICATED");
    });

    it("wraps plain Error into ApiError", async () => {
      mockMarkNotificationUnread.mockRejectedValue(new Error("Network error"));

      const { result } = renderHook(() => useMarkNotificationUnread("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markUnread();
      });

      expect(isApiError(result.current.error!)).toBe(true);
    });
  });

  describe("double-click guard", () => {
    it("only fires one service call when invoked twice while pending", async () => {
      let resolveMark: (value: unknown) => void;
      mockMarkNotificationUnread.mockImplementationOnce(
        () =>
          new Promise<unknown>((resolve) => {
            resolveMark = resolve;
          }),
      );

      const { result } = renderHook(() => useMarkNotificationUnread("n1"), {
        wrapper: TestProvider,
      });

      const firstPromise = result.current.markUnread();

      await act(async () => {
        await result.current.markUnread();
      });

      resolveMark!(undefined);
      await firstPromise;

      expect(mockMarkNotificationUnread).toHaveBeenCalledTimes(1);
    });
  });

  describe("reset", () => {
    it("clears error and returns to idle", async () => {
      mockMarkNotificationUnread.mockRejectedValue(
        makeApiError(404, "NOTIFICATION_NOT_FOUND"),
      );

      const { result } = renderHook(() => useMarkNotificationUnread("n1"), {
        wrapper: TestProvider,
      });

      await act(async () => {
        await result.current.markUnread();
      });

      act(() => {
        result.current.reset();
      });

      expect(result.current.state).toBe("idle");
      expect(result.current.error).toBeNull();
    });
  });
});
