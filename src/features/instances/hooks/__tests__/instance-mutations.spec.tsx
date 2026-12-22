import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, isApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { useCloseInstance } from "@/features/instances/hooks/useCloseInstance";
import { useCreateInstance } from "@/features/instances/hooks/useCreateInstance";
import { useJoinInstance } from "@/features/instances/hooks/useJoinInstance";
import { useLeaveInstance } from "@/features/instances/hooks/useLeaveInstance";
import { useStartInstance } from "@/features/instances/hooks/useStartInstance";

import type { ReactNode } from "react";

const mockCreateInstance = vi.fn();
const mockJoinInstance = vi.fn();
const mockStartInstance = vi.fn();
const mockStartCountdown = vi.fn();
const mockCloseInstance = vi.fn();

vi.mock("@/features/instances/services/instances.service", () => ({
  createInstance: (...args: unknown[]) => mockCreateInstance(...args),
  joinInstance: (...args: unknown[]) => mockJoinInstance(...args),
  startInstance: (...args: unknown[]) => mockStartInstance(...args),
  startCountdown: (...args: unknown[]) => mockStartCountdown(...args),
  closeInstance: (...args: unknown[]) => mockCloseInstance(...args),
}));

function makeApiError(status: number, code: string) {
  const wireBody = {
    type: "about:blank",
    title: `Error ${status}`,
    status,
    code,
    extensions: { code },
  };
  const err = {
    isAxiosError: true,
    name: "AxiosError",
    message: `Mock ${status}: ${code}`,
    response: {
      status,
      statusText: "Error",
      headers: {},
      config: {},
      data: wireBody,
    },
    config: undefined,
    request: undefined,
    toJSON: () => ({}),
  };
  return new ApiError(
    err as unknown as ConstructorParameters<typeof ApiError>[0],
  );
}

function TestProvider({ children }: { children: ReactNode }) {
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

const hostStartPermissions = {
  canJoin: false,
  canLeave: false,
  canStart: true,
  canCancel: false,
  canClose: false,
  role: "host" as const,
  isAuthenticated: true,
};

const hostClosePermissions = {
  canJoin: false,
  canLeave: false,
  canStart: false,
  canCancel: false,
  canClose: true,
  role: "host" as const,
  isAuthenticated: true,
};

const playerPermissions = {
  canJoin: true,
  canLeave: true,
  canStart: false,
  canCancel: false,
  canClose: false,
  role: "player" as const,
  isAuthenticated: true,
};

describe("instance mutation hooks", () => {
  let invalidateQueriesSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateInstance.mockReset();
    mockJoinInstance.mockReset();
    mockStartInstance.mockReset();
    mockStartCountdown.mockReset();
    mockCloseInstance.mockReset();
    invalidateQueriesSpy = vi
      .spyOn(getQueryClient(), "invalidateQueries")
      .mockResolvedValue(undefined as never);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("useCreateInstance", () => {
    it("initializes with idle state and no error", () => {
      const { result } = renderHook(() => useCreateInstance());

      expect(result.current.state).toBe("idle");
      expect(result.current.isCreating).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it("successfully creates an instance and updates state", async () => {
      const mockResponse = { instanceId: "inst-123", message: "Created" };
      mockCreateInstance.mockResolvedValueOnce(mockResponse);

      const { result } = renderHook(() => useCreateInstance());

      let outcome: unknown;
      await act(async () => {
        outcome = await result.current.create({
          quizId: "quiz-1",
          maxPlayers: 8,
        });
      });

      expect(mockCreateInstance).toHaveBeenCalledWith({
        quizId: "quiz-1",
        maxPlayers: 8,
      });
      expect(outcome).toEqual(mockResponse);
      expect(result.current.state).toBe("success");
      expect(result.current.isCreating).toBe(false);
      expect(result.current.error).toBeNull();
      expect(invalidateQueriesSpy).toHaveBeenCalled();
    });

    it("handles creation errors and sets error state", async () => {
      const apiError = new ApiError({
        status: 400,
        code: "GLOBAL_VALIDATION_FAILED",
        message: "Invalid quiz",
      } as unknown as ConstructorParameters<typeof ApiError>[0]);
      mockCreateInstance.mockRejectedValueOnce(apiError);

      const { result } = renderHook(() => useCreateInstance());

      await act(async () => {
        try {
          await result.current.create({ quizId: "bad-quiz" });
        } catch {
          // Expected throw
        }
      });

      expect(result.current.state).toBe("error");
      expect(result.current.isCreating).toBe(false);
      expect(result.current.error).toBeDefined();
      expect(result.current.error?.code).toBe("GLOBAL_VALIDATION_FAILED");
    });

    it("resets state when reset() is called", async () => {
      const apiError = new ApiError({
        status: 500,
        code: "GLOBAL_INTERNAL_ERROR",
        message: "Server error",
      } as unknown as ConstructorParameters<typeof ApiError>[0]);
      mockCreateInstance.mockRejectedValueOnce(apiError);

      const { result } = renderHook(() => useCreateInstance());

      await act(async () => {
        try {
          await result.current.create({ quizId: "quiz-1" });
        } catch {
          // Expected
        }
      });

      expect(result.current.state).toBe("error");

      act(() => {
        result.current.reset();
      });

      expect(result.current.state).toBe("idle");
      expect(result.current.error).toBeNull();
    });
  });

  describe("useJoinInstance", () => {
    describe("initialization", () => {
      it("starts in idle state", () => {
        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });
        expect(result.current.state).toBe("idle");
        expect(result.current.error).toBeNull();
      });

      it("join is a no-op when instanceId is null", async () => {
        const { result } = renderHook(() => useJoinInstance(null), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(mockJoinInstance).not.toHaveBeenCalled();
      });
    });

    describe("success path", () => {
      it("transitions to success state and invalidates queries", async () => {
        mockJoinInstance.mockResolvedValue({
          instanceId: "inst-1",
          currentUserRole: "player",
          joinedAt: "2026-01-01T00:00:00Z",
        });

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(result.current.state).toBe("success");
        expect(invalidateQueriesSpy).toHaveBeenCalled();
      });

      it("forwards id to joinInstance", async () => {
        mockJoinInstance.mockResolvedValue({
          instanceId: "inst-1",
          currentUserRole: "player",
          joinedAt: "2026-01-01T00:00:00Z",
        });

        const { result } = renderHook(() => useJoinInstance("inst-42"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(mockJoinInstance).toHaveBeenCalledWith("inst-42");
      });
    });

    describe("error handling", () => {
      it("transitions to error with INSTANCE_NOT_FOUND", async () => {
        mockJoinInstance.mockRejectedValue(
          makeApiError(404, "INSTANCE_NOT_FOUND"),
        );

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(result.current.state).toBe("error");
        expect(isApiError(result.current.error!)).toBe(true);
      });

      it("transitions to error with INSTANCE_CLOSED", async () => {
        mockJoinInstance.mockRejectedValue(
          makeApiError(409, "INSTANCE_CLOSED"),
        );

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(result.current.state).toBe("error");
      });

      it("transitions to error with INSTANCE_FULL", async () => {
        mockJoinInstance.mockRejectedValue(makeApiError(409, "INSTANCE_FULL"));

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(result.current.state).toBe("error");
      });

      it("transitions to error with INSTANCE_ALREADY_JOINED", async () => {
        mockJoinInstance.mockRejectedValue(
          makeApiError(409, "INSTANCE_ALREADY_JOINED"),
        );

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(result.current.state).toBe("error");
      });

      it("transitions to error with INSTANCE_AUTH_REQUIRED", async () => {
        mockJoinInstance.mockRejectedValue(
          makeApiError(401, "INSTANCE_AUTH_REQUIRED"),
        );

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(result.current.state).toBe("error");
      });

      it("transitions to error with INSTANCE_FORBIDDEN", async () => {
        mockJoinInstance.mockRejectedValue(
          makeApiError(403, "INSTANCE_FORBIDDEN"),
        );

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(result.current.state).toBe("error");
      });

      it("wraps plain errors as ApiError", async () => {
        mockJoinInstance.mockRejectedValue(new Error("Network failure"));

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        expect(result.current.state).toBe("error");
        expect(isApiError(result.current.error!)).toBe(true);
      });
    });

    describe("double-click guard", () => {
      it("allows only one mutation call when invoked twice in flight", async () => {
        let resolveJoin: (value: unknown) => void;
        mockJoinInstance.mockImplementationOnce(
          () =>
            new Promise<unknown>((resolve) => {
              resolveJoin = resolve;
            }),
        );

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        const firstPromise = result.current.join();

        await act(async () => {
          await result.current.join();
        });

        resolveJoin!({
          instanceId: "inst-1",
          currentUserRole: "player",
          joinedAt: "2026-01-01T00:00:00Z",
        });
        await firstPromise;

        expect(mockJoinInstance).toHaveBeenCalledTimes(1);
      });
    });

    describe("no blind retry", () => {
      it("does not auto-retry after an error", async () => {
        mockJoinInstance.mockRejectedValue(
          makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
        );

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
        });

        await new Promise((r) => setTimeout(r, 10));
        expect(mockJoinInstance).toHaveBeenCalledTimes(1);
      });
    });

    describe("reset", () => {
      it("clears error and returns to idle", async () => {
        mockJoinInstance.mockRejectedValue(
          makeApiError(404, "INSTANCE_NOT_FOUND"),
        );

        const { result } = renderHook(() => useJoinInstance("inst-1"), {
          wrapper: TestProvider,
        });

        await act(async () => {
          await result.current.join();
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

  describe("useLeaveInstance", () => {
    describe("initialization", () => {
      it("starts in idle state", () => {
        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave: null }),
          { wrapper: TestProvider },
        );
        expect(result.current.state).toBe("idle");
        expect(result.current.error).toBeNull();
      });

      it("leave is a no-op when instanceId is null", async () => {
        const emitLeave = vi.fn().mockResolvedValue(undefined);
        const { result } = renderHook(
          () => useLeaveInstance(null, { emitLeave }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.leave();
        });

        expect(emitLeave).not.toHaveBeenCalled();
      });

      it("leave is a no-op when emitLeave is null", async () => {
        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave: null }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.leave();
        });

        expect(result.current.state).toBe("idle");
      });
    });

    describe("success path", () => {
      it("transitions to success state after socket emit", async () => {
        const emitLeave = vi.fn().mockResolvedValue(undefined);
        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.leave();
        });

        expect(result.current.state).toBe("success");
        expect(emitLeave).toHaveBeenCalled();
      });
    });

    describe("error handling", () => {
      it("transitions to error state with typed error code", async () => {
        const emitLeave = vi
          .fn()
          .mockRejectedValue(makeApiError(404, "INSTANCE_NOT_FOUND"));
        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.leave();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error with INSTANCE_NOT_JOINED", async () => {
        const emitLeave = vi
          .fn()
          .mockRejectedValue(makeApiError(409, "INSTANCE_NOT_JOINED"));
        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.leave();
        });

        expect(result.current.state).toBe("error");
      });

      it("transitions to error with INSTANCE_AUTH_REQUIRED", async () => {
        const emitLeave = vi
          .fn()
          .mockRejectedValue(makeApiError(401, "INSTANCE_AUTH_REQUIRED"));
        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.leave();
        });

        expect(result.current.state).toBe("error");
      });

      it("transitions to error with INSTANCE_FORBIDDEN", async () => {
        const emitLeave = vi
          .fn()
          .mockRejectedValue(makeApiError(403, "INSTANCE_FORBIDDEN"));
        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.leave();
        });

        expect(result.current.state).toBe("error");
      });
    });

    describe("double-click guard", () => {
      it("allows only one mutation call when invoked twice in flight", async () => {
        let resolveLeave: () => void;
        const emitLeave = vi.fn(
          () =>
            new Promise<void>((resolve) => {
              resolveLeave = resolve;
            }),
        );

        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave }),
          { wrapper: TestProvider },
        );

        const firstPromise = result.current.leave();

        await act(async () => {
          await result.current.leave();
        });

        resolveLeave!();
        await firstPromise;

        expect(emitLeave).toHaveBeenCalledTimes(1);
      });
    });

    describe("reset", () => {
      it("clears error and returns to idle", async () => {
        const emitLeave = vi
          .fn()
          .mockRejectedValue(makeApiError(404, "INSTANCE_NOT_FOUND"));
        const { result } = renderHook(
          () => useLeaveInstance("inst-1", { emitLeave }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.leave();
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

  describe("useStartInstance", () => {
    describe("initialization", () => {
      it("starts in idle state", () => {
        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );
        expect(result.current.state).toBe("idle");
        expect(result.current.error).toBeNull();
      });

      it("start is a no-op when instanceId is null", async () => {
        const { result } = renderHook(
          () => useStartInstance(null, hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(mockStartInstance).not.toHaveBeenCalled();
      });

      it("start is a no-op when permissions.canStart is false", async () => {
        const { result } = renderHook(
          () => useStartInstance("inst-1", playerPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(mockStartInstance).not.toHaveBeenCalled();
      });

      it("surfaces INSTANCE_HOST_REQUIRED locally when canStart is false", async () => {
        const { result } = renderHook(
          () => useStartInstance("inst-1", playerPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });
    });

    describe("success path", () => {
      it("transitions to success state and invalidates queries", async () => {
        mockStartInstance.mockResolvedValue({
          instanceId: "inst-1",
          status: "running",
          startedAt: "2026-01-01T00:00:00Z",
        });

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("success");
        expect(invalidateQueriesSpy).toHaveBeenCalled();
      });

      it("forwards id to startInstance", async () => {
        mockStartInstance.mockResolvedValue({
          instanceId: "inst-1",
          status: "running",
          startedAt: "2026-01-01T00:00:00Z",
        });

        const { result } = renderHook(
          () => useStartInstance("inst-42", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(mockStartInstance).toHaveBeenCalledWith("inst-42");
      });
    });

    describe("error handling", () => {
      it("transitions to error state when service rejects with INSTANCE_HOST_REQUIRED", async () => {
        mockStartInstance.mockRejectedValue(
          makeApiError(403, "INSTANCE_HOST_REQUIRED"),
        );

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("error");
        expect(isApiError(result.current.error!)).toBe(true);
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error state when service rejects with INSTANCE_INVALID_TRANSITION", async () => {
        mockStartInstance.mockRejectedValue(
          makeApiError(409, "INSTANCE_INVALID_TRANSITION"),
        );

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error state when service rejects with INSTANCE_NOT_FOUND", async () => {
        mockStartInstance.mockRejectedValue(
          makeApiError(404, "INSTANCE_NOT_FOUND"),
        );

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error state when service rejects with INSTANCE_AUTH_REQUIRED", async () => {
        mockStartInstance.mockRejectedValue(
          makeApiError(401, "INSTANCE_AUTH_REQUIRED"),
        );

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error state when service rejects with INSTANCE_FORBIDDEN", async () => {
        mockStartInstance.mockRejectedValue(
          makeApiError(403, "INSTANCE_FORBIDDEN"),
        );

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("wraps plain errors as ApiError", async () => {
        mockStartInstance.mockRejectedValue(new Error("Network failure"));

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("error");
        expect(isApiError(result.current.error!)).toBe(true);
      });
    });

    describe("double-click guard", () => {
      it("allows only one mutation call when invoked twice in flight", async () => {
        let resolveStart: (value: unknown) => void;
        mockStartInstance.mockImplementationOnce(
          () =>
            new Promise<unknown>((resolve) => {
              resolveStart = resolve;
            }),
        );

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        const firstPromise = result.current.start();

        await act(async () => {
          await result.current.start();
        });

        resolveStart!({
          instanceId: "inst-1",
          status: "running",
          startedAt: "2026-01-01T00:00:00Z",
        });
        await firstPromise;

        expect(mockStartInstance).toHaveBeenCalledTimes(1);
      });
    });

    describe("reset", () => {
      it("clears error and returns to idle", async () => {
        mockStartInstance.mockRejectedValue(
          makeApiError(403, "INSTANCE_HOST_REQUIRED"),
        );

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(result.current.state).toBe("error");

        act(() => {
          result.current.reset();
        });

        expect(result.current.state).toBe("idle");
        expect(result.current.error).toBeNull();
      });
    });

    describe("open status & countdown flow", () => {
      it("calls startCountdown when options.status is open", async () => {
        mockStartCountdown.mockResolvedValue({
          instanceId: "inst-1",
          status: "countdown",
          countdownStartedAt: "2026-01-01T00:00:00Z",
          countdownEndsAt: "2026-01-01T00:00:05Z",
        });

        const { result } = renderHook(
          () =>
            useStartInstance("inst-1", hostStartPermissions, {
              status: "open",
            }),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(mockStartCountdown).toHaveBeenCalledWith("inst-1", {});
        expect(mockStartInstance).not.toHaveBeenCalled();
        expect(result.current.state).toBe("success");
      });

      it("falls back to startCountdown when startInstance throws INSTANCE_NOT_IN_COUNTDOWN", async () => {
        mockStartInstance.mockRejectedValue(
          makeApiError(409, "INSTANCE_NOT_IN_COUNTDOWN"),
        );
        mockStartCountdown.mockResolvedValue({
          instanceId: "inst-1",
          status: "countdown",
          countdownStartedAt: "2026-01-01T00:00:00Z",
          countdownEndsAt: "2026-01-01T00:00:05Z",
        });

        const { result } = renderHook(
          () => useStartInstance("inst-1", hostStartPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.start();
        });

        expect(mockStartInstance).toHaveBeenCalledWith("inst-1");
        expect(mockStartCountdown).toHaveBeenCalledWith("inst-1", {});
        expect(result.current.state).toBe("success");
      });
    });
  });

  describe("useCloseInstance", () => {
    describe("initialization", () => {
      it("starts in idle state", () => {
        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );
        expect(result.current.state).toBe("idle");
        expect(result.current.error).toBeNull();
      });

      it("close is a no-op when instanceId is null", async () => {
        const { result } = renderHook(
          () => useCloseInstance(null, hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(mockCloseInstance).not.toHaveBeenCalled();
      });

      it("close is a no-op when permissions.canClose is false", async () => {
        const { result } = renderHook(
          () => useCloseInstance("inst-1", playerPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(mockCloseInstance).not.toHaveBeenCalled();
      });

      it("surfaces INSTANCE_HOST_REQUIRED locally when canClose is false", async () => {
        const { result } = renderHook(
          () => useCloseInstance("inst-1", playerPermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });
    });

    describe("success path", () => {
      it("transitions to success state and invalidates queries", async () => {
        mockCloseInstance.mockResolvedValue({
          instanceId: "inst-1",
          status: "closed",
          closedAt: "2026-01-01T00:00:00Z",
        });

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(result.current.state).toBe("success");
        expect(invalidateQueriesSpy).toHaveBeenCalled();
      });

      it("forwards id to closeInstance", async () => {
        mockCloseInstance.mockResolvedValue({
          instanceId: "inst-1",
          status: "closed",
          closedAt: "2026-01-01T00:00:00Z",
        });

        const { result } = renderHook(
          () => useCloseInstance("inst-42", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(mockCloseInstance).toHaveBeenCalledWith("inst-42");
      });
    });

    describe("error handling", () => {
      it("transitions to error state when service rejects with INSTANCE_HOST_REQUIRED", async () => {
        mockCloseInstance.mockRejectedValue(
          makeApiError(403, "INSTANCE_HOST_REQUIRED"),
        );

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(result.current.state).toBe("error");
        expect(isApiError(result.current.error!)).toBe(true);
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error state when service rejects with INSTANCE_INVALID_TRANSITION", async () => {
        mockCloseInstance.mockRejectedValue(
          makeApiError(409, "INSTANCE_INVALID_TRANSITION"),
        );

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error state when service rejects with INSTANCE_NOT_FOUND", async () => {
        mockCloseInstance.mockRejectedValue(
          makeApiError(404, "INSTANCE_NOT_FOUND"),
        );

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error state when service rejects with INSTANCE_AUTH_REQUIRED", async () => {
        mockCloseInstance.mockRejectedValue(
          makeApiError(401, "INSTANCE_AUTH_REQUIRED"),
        );

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("transitions to error state when service rejects with INSTANCE_FORBIDDEN", async () => {
        mockCloseInstance.mockRejectedValue(
          makeApiError(403, "INSTANCE_FORBIDDEN"),
        );

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(result.current.state).toBe("error");
        expect(result.current.error).not.toBeNull();
      });

      it("wraps plain errors as ApiError", async () => {
        mockCloseInstance.mockRejectedValue(new Error("Network failure"));

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
        });

        expect(result.current.state).toBe("error");
        expect(isApiError(result.current.error!)).toBe(true);
      });
    });

    describe("double-click guard", () => {
      it("allows only one mutation call when invoked twice in flight", async () => {
        let resolveClose: (value: unknown) => void;
        mockCloseInstance.mockImplementationOnce(
          () =>
            new Promise<unknown>((resolve) => {
              resolveClose = resolve;
            }),
        );

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        const firstPromise = result.current.close();

        await act(async () => {
          await result.current.close();
        });

        resolveClose!({
          instanceId: "inst-1",
          status: "closed",
          closedAt: "2026-01-01T00:00:00Z",
        });
        await firstPromise;

        expect(mockCloseInstance).toHaveBeenCalledTimes(1);
      });
    });

    describe("reset", () => {
      it("clears error and returns to idle", async () => {
        mockCloseInstance.mockRejectedValue(
          makeApiError(403, "INSTANCE_HOST_REQUIRED"),
        );

        const { result } = renderHook(
          () => useCloseInstance("inst-1", hostClosePermissions),
          { wrapper: TestProvider },
        );

        await act(async () => {
          await result.current.close();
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
});
