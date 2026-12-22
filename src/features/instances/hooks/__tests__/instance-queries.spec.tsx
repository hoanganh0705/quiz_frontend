import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, isApiError } from "@/lib/api";

import { useInstance } from "@/features/instances/hooks/useInstance";
import { useInstancePlayers } from "@/features/instances/hooks/useInstancePlayers";
import {
  extractInstanceItems,
  useListInstances,
} from "@/features/instances/hooks/useListInstances";

import type { ReactNode } from "react";

const mockGetInstance = vi.fn();
const mockListInstancePlayers = vi.fn();
const mockListInstances = vi.fn();

const mockSocketOn = vi.fn();
const mockSocketOff = vi.fn();
const mockSocket = {
  on: mockSocketOn,
  off: mockSocketOff,
};

vi.mock("@/lib/realtime", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/realtime")>("@/lib/realtime");
  return {
    ...actual,
    useSocket: () => ({
      connectionState: "connected",
      socket: mockSocket,
    }),
  };
});

vi.mock("@/features/instances/services/instances.service", () => ({
  getInstance: (...args: unknown[]) => mockGetInstance(...args),
  listInstancePlayers: (...args: unknown[]) => mockListInstancePlayers(...args),
  listInstances: (...args: unknown[]) => mockListInstances(...args),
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

describe("instance query hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetInstance.mockReset();
    mockListInstancePlayers.mockReset();
    mockListInstances.mockReset();
    mockSocketOn.mockReset();
    mockSocketOff.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  describe("useInstance", () => {
    describe("null id short-circuit", () => {
      it("does not call service when id is null", async () => {
        const { result } = renderHook(() => useInstance(null, null), {
          wrapper: TestProvider,
        });

        await new Promise((r) => setTimeout(r, 10));
        expect(mockGetInstance).not.toHaveBeenCalled();
        expect(result.current.instance).toBeNull();
      });
    });

    describe("service forwarding", () => {
      it("forwards id to getInstance and returns synthesised id alias", async () => {
        mockGetInstance.mockResolvedValue({
          data: {
            instanceId: "inst-1",
            quizId: "quiz-1",
            status: "open",
            hostUserId: "host-1",
            maxPlayers: 12,
            currentPlayers: 3,
            currentUserRole: "host",
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
          },
          meta: undefined,
        });

        const { result } = renderHook(() => useInstance("inst-1", null), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.instance).not.toBeNull();
        });
        expect(mockGetInstance).toHaveBeenCalledWith("inst-1");
        expect(result.current.instance?.id).toBe("inst-1");
        expect(result.current.instance?.instanceId).toBe("inst-1");
        expect(result.current.instance?.status).toBe("open");
      });

      it("handles unwrapped raw instance response from service layer", async () => {
        mockGetInstance.mockResolvedValue({
          instanceId: "inst-2",
          quizId: "quiz-2",
          status: "open",
          hostUserId: "host-2",
          maxPlayers: 10,
          playerCount: 1,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
          players: [{ userId: "u-2", username: "player2", role: "player" }],
        });

        const { result } = renderHook(() => useInstance("inst-2", "host-2"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.instance).not.toBeNull();
        });
        expect(result.current.instance?.id).toBe("inst-2");
        expect(result.current.instance?.currentUserRole).toBe("host");
      });
    });

    describe("typed error mapping", () => {
      it("surfaces a typed ApiError for INSTANCE_NOT_FOUND", async () => {
        mockGetInstance.mockRejectedValue(
          makeApiError(404, "INSTANCE_NOT_FOUND"),
        );

        const { result } = renderHook(() => useInstance("inst-1", null), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.error).not.toBeNull();
        });
        expect(isApiError(result.current.error!)).toBe(true);
      });

      it("surfaces a typed ApiError for INSTANCE_AUTH_REQUIRED", async () => {
        mockGetInstance.mockRejectedValue(
          makeApiError(401, "INSTANCE_AUTH_REQUIRED"),
        );

        const { result } = renderHook(() => useInstance("inst-1", null), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.error).not.toBeNull();
        });
        expect(isApiError(result.current.error!)).toBe(true);
      });

      it("surfaces a typed ApiError for INSTANCE_FORBIDDEN", async () => {
        mockGetInstance.mockRejectedValue(
          makeApiError(403, "INSTANCE_FORBIDDEN"),
        );

        const { result } = renderHook(() => useInstance("inst-1", null), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.error).not.toBeNull();
        });
        expect(isApiError(result.current.error!)).toBe(true);
      });

      it("surfaces a typed ApiError for INSTANCE_CLOSED", async () => {
        mockGetInstance.mockRejectedValue(
          makeApiError(409, "INSTANCE_CLOSED"),
        );

        const { result } = renderHook(() => useInstance("inst-1", null), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.error).not.toBeNull();
        });
        expect(isApiError(result.current.error!)).toBe(true);
      });

      it("wraps plain errors as ApiError", async () => {
        mockGetInstance.mockRejectedValue(new Error("Network failure"));

        const { result } = renderHook(() => useInstance("inst-1", null), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.error).not.toBeNull();
        });
        expect(isApiError(result.current.error!)).toBe(true);
      });
    });

    describe("refresh", () => {
      it("exposes a refresh function", async () => {
        mockGetInstance.mockResolvedValue({
          data: {
            instanceId: "inst-1",
            quizId: "quiz-1",
            status: "open",
            hostUserId: "host-1",
            maxPlayers: 12,
            currentPlayers: 3,
            currentUserRole: "host",
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
          },
        });

        const { result } = renderHook(() => useInstance("inst-1", null), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.instance).not.toBeNull();
        });

        expect(typeof result.current.refresh).toBe("function");
      });
    });
  });

  describe("useInstancePlayers", () => {
    describe("service forwarding", () => {
      it("forwards id to listInstancePlayers", async () => {
        mockListInstancePlayers.mockResolvedValue({
          data: [
            {
              userId: "u1",
              username: "user1",
              displayName: "User 1",
              role: "host",
              joinedAt: "2026-01-01T00:00:00Z",
              isConnected: true,
            },
          ],
          meta: {
            pagination: { limit: 20, nextCursor: null, hasNextPage: false },
          },
        });

        const { result } = renderHook(() => useInstancePlayers("inst-1"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.items.length).toBeGreaterThan(0);
        });

        expect(mockListInstancePlayers).toHaveBeenCalled();
      });

      it("handles unwrapped raw player array from service layer", async () => {
        mockListInstancePlayers.mockResolvedValue([
          {
            userId: "u1",
            username: "user1",
            displayName: "User 1",
            role: "player",
            joinedAt: "2026-01-01T00:00:00Z",
            isConnected: true,
          },
        ]);

        const { result } = renderHook(() => useInstancePlayers("inst-1"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.items.length).toBe(1);
        });
        expect(result.current.items[0].id).toBe("u1");
      });
    });

    describe("id alias synthesis", () => {
      it("synthesises id alias from userId", async () => {
        mockListInstancePlayers.mockResolvedValue({
          data: [
            {
              userId: "u1",
              username: "user1",
              displayName: "User 1",
              role: "host",
              joinedAt: "2026-01-01T00:00:00Z",
              isConnected: true,
            },
          ],
          meta: {
            pagination: { limit: 20, nextCursor: null, hasNextPage: false },
          },
        });

        const { result } = renderHook(() => useInstancePlayers("inst-1"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.items.length).toBe(1);
        });
        expect(result.current.items[0]).toMatchObject({
          id: "u1",
          userId: "u1",
        });
      });
    });

    describe("typed error mapping", () => {
      it("surfaces a typed ApiError for INSTANCE_NOT_FOUND", async () => {
        mockListInstancePlayers.mockRejectedValue(
          makeApiError(404, "INSTANCE_NOT_FOUND"),
        );

        const { result } = renderHook(() => useInstancePlayers("inst-1"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.error).not.toBeNull();
        });
        expect(isApiError(result.current.error!)).toBe(true);
      });

      it("surfaces a typed ApiError for INSTANCE_AUTH_REQUIRED", async () => {
        mockListInstancePlayers.mockRejectedValue(
          makeApiError(401, "INSTANCE_AUTH_REQUIRED"),
        );

        const { result } = renderHook(() => useInstancePlayers("inst-1"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.error).not.toBeNull();
        });
        expect(isApiError(result.current.error!)).toBe(true);
      });

      it("surfaces a typed ApiError for INSTANCE_FORBIDDEN", async () => {
        mockListInstancePlayers.mockRejectedValue(
          makeApiError(403, "INSTANCE_FORBIDDEN"),
        );

        const { result } = renderHook(() => useInstancePlayers("inst-1"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.error).not.toBeNull();
        });
        expect(isApiError(result.current.error!)).toBe(true);
      });
    });

    describe("pagination", () => {
      it("returns hasMore true when server reports nextCursor", async () => {
        mockListInstancePlayers.mockResolvedValue({
          data: [
            {
              userId: "u1",
              username: "user1",
              displayName: "User 1",
              role: "host",
              joinedAt: "2026-01-01T00:00:00Z",
              isConnected: true,
            },
          ],
          meta: {
            pagination: { limit: 20, nextCursor: "c-2", hasNextPage: true },
          },
        });

        const { result } = renderHook(() => useInstancePlayers("inst-1"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.hasMore).toBe(true);
        });
      });

      it("exposes a loadMore function", async () => {
        mockListInstancePlayers.mockResolvedValue({
          data: [
            {
              userId: "u1",
              username: "user1",
              displayName: "User 1",
              role: "host",
              joinedAt: "2026-01-01T00:00:00Z",
              isConnected: true,
            },
          ],
          meta: {
            pagination: { limit: 20, nextCursor: "c-2", hasNextPage: true },
          },
        });

        const { result } = renderHook(() => useInstancePlayers("inst-1"), {
          wrapper: TestProvider,
        });

        await waitFor(() => {
          expect(result.current.items.length).toBe(1);
        });
        expect(typeof result.current.loadMore).toBe("function");
      });
    });

    describe("null id short-circuit", () => {
      it("does not call service when id is null", async () => {
        const { result } = renderHook(() => useInstancePlayers(null), {
          wrapper: TestProvider,
        });
        void result;

        await new Promise((r) => setTimeout(r, 10));
        expect(mockListInstancePlayers).not.toHaveBeenCalled();
      });
    });
  });

  describe("extractInstanceItems", () => {
    it("handles null or undefined input", () => {
      expect(extractInstanceItems(null)).toEqual([]);
      expect(extractInstanceItems(undefined)).toEqual([]);
    });

    it("handles flat array of instance items", () => {
      const items = [{ instanceId: "i-1", quizTitle: "Quiz 1" }];
      expect(extractInstanceItems(items)).toEqual(items);
    });

    it("handles nested pagination wrapper object", () => {
      const items = [{ instanceId: "i-1", quizTitle: "Quiz 1" }];
      expect(extractInstanceItems({ items })).toEqual(items);
    });

    it("handles array containing pagination wrappers", () => {
      const items = [{ instanceId: "i-1", quizTitle: "Quiz 1" }];
      expect(extractInstanceItems([{ items }])).toEqual(items);
    });
  });

  describe("useListInstances", () => {
    it("fetches and returns instances", async () => {
      const mockData = [
        {
          instanceId: "inst-1",
          quizId: "q-1",
          quizTitle: "Science Trivia",
          quizSlug: "science-trivia",
          hostUserId: "u-1",
          hostUsername: "alice",
          playerCount: 3,
          status: "open",
          difficulty: "medium",
          durationMs: 300000,
          createdAt: "2026-01-01T00:00:00Z",
        },
      ];
      mockListInstances.mockResolvedValueOnce(mockData);

      const { result } = renderHook(() => useListInstances(), {
        wrapper: TestProvider,
      });

      await waitFor(() => {
        expect(result.current.instances).toHaveLength(1);
      });

      expect(result.current.instances[0]?.quizTitle).toBe("Science Trivia");
      expect(result.current.error).toBeNull();
    });

    it("updates player count when instance_player_count_updated event is received", async () => {
      const mockData = [
        {
          instanceId: "inst-1",
          quizId: "q-1",
          quizTitle: "Science Trivia",
          quizSlug: "science-trivia",
          hostUserId: "u-1",
          hostUsername: "alice",
          playerCount: 1,
          status: "open",
          difficulty: "medium",
          durationMs: 300000,
          createdAt: "2026-01-01T00:00:00Z",
        },
      ];
      mockListInstances.mockResolvedValueOnce(mockData);

      const registeredHandlers: Record<string, (data: unknown) => void> = {};
      mockSocketOn.mockImplementation(
        (event: string, handler: (data: unknown) => void) => {
          registeredHandlers[event] = handler;
        },
      );

      const { result } = renderHook(() => useListInstances(), {
        wrapper: TestProvider,
      });

      await waitFor(() => {
        expect(result.current.instances).toHaveLength(1);
      });

      expect(result.current.instances[0]?.playerCount).toBe(1);

      registeredHandlers["instance_player_count_updated"]?.({
        instanceId: "inst-1",
        playerCount: 5,
      });

      await waitFor(() => {
        expect(result.current.instances[0]?.playerCount).toBe(5);
      });
    });

    it("marks instance as closed when instance_closed event is received", async () => {
      const mockData = [
        {
          instanceId: "inst-1",
          quizId: "q-1",
          quizTitle: "Science Trivia",
          quizSlug: "science-trivia",
          hostUserId: "u-1",
          hostUsername: "alice",
          playerCount: 3,
          status: "open",
          difficulty: "medium",
          durationMs: 300000,
          createdAt: "2026-01-01T00:00:00Z",
        },
      ];
      mockListInstances.mockResolvedValueOnce(mockData);

      const registeredHandlers: Record<string, (data: unknown) => void> = {};
      mockSocketOn.mockImplementation(
        (event: string, handler: (data: unknown) => void) => {
          registeredHandlers[event] = handler;
        },
      );

      const { result } = renderHook(() => useListInstances(), {
        wrapper: TestProvider,
      });

      await waitFor(() => {
        expect(result.current.instances).toHaveLength(1);
      });

      registeredHandlers["instance_closed"]?.({
        instanceId: "inst-1",
      });

      await waitFor(() => {
        expect(result.current.instances[0]?.status).toBe("closed");
        expect(result.current.instances[0]?.playerCount).toBe(0);
      });
    });
  });
});
