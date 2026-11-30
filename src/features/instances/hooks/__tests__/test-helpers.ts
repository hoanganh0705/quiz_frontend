import { vi } from "vitest";

import type {
  InstanceStatus,
  InstanceRole,
  InstancePlayerStatus,
  InstanceLifecycleErrorCode,
  InstanceSummary,
  InstanceDetail,
  InstancePlayer,
  InstanceLifecycleEventType,
  InstanceLifecycleEvent,
  PlayerJoinEvent,
  PlayerLeaveEvent,
  InstanceSocketEvent,
  InstanceSocketConnectionState,
  InstanceJoinOutcome,
  InstanceLeaveOutcome,
  InstanceStartOutcome,
  InstanceCloseOutcome,
  InstanceLifecycleMutationState,
  InstancePermissions,
  INSTANCE_CACHE_KEYS,
  InstanceInvalidationKeys,
} from "@/features/instances/types/instance.types";

export type _Refs = {
  InstanceStatus: InstanceStatus;
  InstanceRole: InstanceRole;
  InstancePlayerStatus: InstancePlayerStatus;
  InstanceLifecycleErrorCode: InstanceLifecycleErrorCode;
  InstanceSummary: InstanceSummary;
  InstanceDetail: InstanceDetail;
  InstancePlayer: InstancePlayer;
  InstanceLifecycleEventType: InstanceLifecycleEventType;
  InstanceLifecycleEvent: InstanceLifecycleEvent;
  PlayerJoinEvent: PlayerJoinEvent;
  PlayerLeaveEvent: PlayerLeaveEvent;
  InstanceSocketEvent: InstanceSocketEvent;
  InstanceSocketConnectionState: InstanceSocketConnectionState;
  InstanceJoinOutcome: InstanceJoinOutcome;
  InstanceLeaveOutcome: InstanceLeaveOutcome;
  InstanceStartOutcome: InstanceStartOutcome;
  InstanceCloseOutcome: InstanceCloseOutcome;
  InstanceLifecycleMutationState: InstanceLifecycleMutationState;
  InstancePermissions: InstancePermissions;
  INSTANCE_CACHE_KEYS: typeof INSTANCE_CACHE_KEYS;
  InstanceInvalidationKeys: InstanceInvalidationKeys;
};

export function makeApiError(status: number, code: string) {
  const wireBody = {
    type: "about:blank",
    title: `Error ${status}`,
    status,
    code,
    extensions: { code },
  };

  return {
    message: `Mock ${status}: ${code}`,
    isAxiosError: true,
    name: "AxiosError",
    toJSON: () => ({}),
    response: {
      status,
      data: wireBody,
    },
    config: undefined,
    request: undefined,
  } as never;
}

export const FULL_DETAIL: InstanceDetail = {
  id: "inst-1",
  instanceId: "inst-1",
  quizId: "quiz-1",
  quizTitle: "Test Quiz",
  quizSlug: "test-quiz",
  status: "open",
  hostUserId: "host-1",
  hostUsername: "host1",
  difficulty: "medium",
  durationMs: 60_000,
  passingScorePercent: 60,
  rewardXp: 100,
  maxPlayers: 12,
  players: [],
  currentUserRole: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

export function makeDetail(
  overrides: Partial<InstanceDetail> = {},
): InstanceDetail {
  return {
    ...FULL_DETAIL,
    ...overrides,
  } as InstanceDetail;
}

export function makePlayer(
  overrides: Partial<InstancePlayer> = {},
): InstancePlayer {
  return {
    id: "user-1",
    userId: "user-1",
    username: "user1",
    displayName: "User 1",
    role: "player",
    joinedAt: "2026-01-01T00:00:00Z",
    isConnected: true,
    ...overrides,
  } as InstancePlayer;
}

export const HOST_PERMISSIONS: InstancePermissions = {
  canJoin: false,
  canLeave: false,
  canStart: true,
  canCancel: true,
  canClose: false,
  role: "host",
  isAuthenticated: true,
};

export const PLAYER_PERMISSIONS: InstancePermissions = {
  canJoin: true,
  canLeave: true,
  canStart: false,
  canCancel: false,
  canClose: false,
  role: "player",
  isAuthenticated: true,
};

export const instanceMocks = {
  useInstance: vi.fn().mockReturnValue({
    instance: null,
    isLoading: false,
    isStale: false,
    error: null,
    refresh: vi.fn().mockResolvedValue(undefined),
  }),
  useInstancePlayers: vi.fn().mockReturnValue({
    players: [],
    isLoading: false,
    isStale: false,
    error: null,
    hasMore: false,
    loadMore: vi.fn(),
    refresh: vi.fn().mockResolvedValue(undefined),
  }),
  useInstancePermissions: vi.fn().mockReturnValue({
    permissions: null,
    isLoading: false,
    error: null,
  }),
  useJoinInstance: vi.fn().mockReturnValue({
    join: vi.fn().mockResolvedValue(undefined),
    state: "idle",
    error: null,
    reset: vi.fn(),
  }),
  useLeaveInstance: vi.fn().mockReturnValue({
    leave: vi.fn().mockResolvedValue(undefined),
    state: "idle",
    error: null,
    reset: vi.fn(),
  }),
  useStartInstance: vi.fn().mockReturnValue({
    start: vi.fn().mockResolvedValue(undefined),
    state: "idle",
    error: null,
    reset: vi.fn(),
  }),
  useCloseInstance: vi.fn().mockReturnValue({
    close: vi.fn().mockResolvedValue(undefined),
    state: "idle",
    error: null,
    reset: vi.fn(),
  }),
  useInstanceSocket: vi.fn().mockReturnValue({
    isLive: false,
    connectionState: "idle",
    socket: null,
    error: null,
    reconnect: vi.fn(),
    disconnect: vi.fn(),
    emitLeave: vi.fn().mockResolvedValue(undefined),
  }),
  useInstanceRealtimeBridge: vi.fn(),
  useInstanceRealtimeRoster: vi.fn().mockReturnValue([]),
  useAuthBootstrap: vi.fn(() => ({
    bootstrapState: "authenticated",
    isAuthenticated: true,
    currentUser: { userId: "user-123", id: "user-123" },
  })),
};

export function installInstanceMocks() {
  return instanceMocks;
}
