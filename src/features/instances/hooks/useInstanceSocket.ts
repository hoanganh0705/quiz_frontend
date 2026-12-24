"use client";

import { useCallback, useEffect, useRef } from "react";

import { useRealtimeEvent } from "@/lib/realtime";

import {
  INSTANCE_JOIN_EVENT,
  normalizeSocketError,
  useInstanceNamespaceSocket,
} from "./useInstanceNamespaceSocket";

import type {
  InstanceLifecycleErrorCode,
  InstancePlayer,
  InstanceSocketConnectionState,
  InstanceSocketEvent,
} from "@/features/instances/types/instance.types";
import type { ApiError } from "@/lib/api";

const INSTANCE_JOINED_EVENT = "instance:joined" as const;
const INSTANCE_JOINED_ALT_EVENT = "instance_joined" as const;
const INSTANCE_LEFT_EVENT = "instance:left" as const;
const INSTANCE_LEFT_ALT_EVENT = "instance_left" as const;
const INSTANCE_STARTED_EVENT = "instance:started" as const;
const INSTANCE_STARTED_ALT_EVENT = "instance_started" as const;
const INSTANCE_CLOSED_EVENT = "instance:closed" as const;
const INSTANCE_CLOSED_ALT_EVENT = "instance_closed" as const;
const PLAYER_JOINED_EVENT = "player:joined" as const;
const PLAYER_JOINED_ALT_EVENT = "player_joined" as const;
const PLAYER_LEFT_EVENT = "player:left" as const;
const PLAYER_LEFT_ALT_EVENT = "player_left" as const;
const COUNTDOWN_STARTED_EVENT = "countdown:started" as const;
const COUNTDOWN_STARTED_ALT_EVENT = "countdown_started" as const;
const COUNTDOWN_CANCELLED_EVENT = "countdown:cancelled" as const;
const COUNTDOWN_CANCELLED_ALT_EVENT = "countdown_cancelled" as const;

type LobbyEventName =
  | typeof INSTANCE_JOINED_EVENT
  | typeof INSTANCE_JOINED_ALT_EVENT
  | typeof INSTANCE_LEFT_EVENT
  | typeof INSTANCE_LEFT_ALT_EVENT
  | typeof INSTANCE_STARTED_EVENT
  | typeof INSTANCE_STARTED_ALT_EVENT
  | typeof INSTANCE_CLOSED_EVENT
  | typeof INSTANCE_CLOSED_ALT_EVENT
  | typeof PLAYER_JOINED_EVENT
  | typeof PLAYER_JOINED_ALT_EVENT
  | typeof PLAYER_LEFT_EVENT
  | typeof PLAYER_LEFT_ALT_EVENT
  | typeof COUNTDOWN_STARTED_EVENT
  | typeof COUNTDOWN_STARTED_ALT_EVENT
  | typeof COUNTDOWN_CANCELLED_EVENT
  | typeof COUNTDOWN_CANCELLED_ALT_EVENT;

const EMIT_LEAVE_EVENT = "leave_instance" as const;

export interface UseInstanceSocketResult {
  connectionState: InstanceSocketConnectionState;
  lastError: ApiError | null;

  subscribe: (handler: (event: InstanceSocketEvent) => void) => () => void;

  emitJoin: () => Promise<void>;

  emitLeave: () => Promise<void>;
}

const LIFECYCLE_ERROR_MAP: Record<string, InstanceLifecycleErrorCode> = {
  INSTANCE_NOT_FOUND: "INSTANCE_NOT_FOUND",
  INSTANCE_CLOSED: "INSTANCE_CLOSED",
  INSTANCE_ALREADY_CLOSED: "INSTANCE_CLOSED",
  INSTANCE_ALREADY_FINISHED: "INSTANCE_CLOSED",
  INSTANCE_FULL: "INSTANCE_FULL",
  INSTANCE_ALREADY_JOINED: "INSTANCE_ALREADY_JOINED",
  INSTANCE_NOT_JOINED: "INSTANCE_NOT_JOINED",
  INSTANCE_HOST_REQUIRED: "INSTANCE_HOST_REQUIRED",
  INSTANCE_NOT_HOST: "INSTANCE_HOST_REQUIRED",
  HOST_REQUIRED: "INSTANCE_HOST_REQUIRED",
  INSTANCE_FORBIDDEN: "INSTANCE_FORBIDDEN",
  INSTANCE_INVALID_TRANSITION: "INSTANCE_INVALID_TRANSITION",
  AUTH_TOKEN_EXPIRED: "INSTANCE_AUTH_REQUIRED",
  AUTH_INVALID_TOKEN: "INSTANCE_AUTH_REQUIRED",
  AUTH_REQUIRED: "INSTANCE_AUTH_REQUIRED",
  GLOBAL_UNAUTHENTICATED: "INSTANCE_AUTH_REQUIRED",
  GLOBAL_FORBIDDEN: "GLOBAL_FORBIDDEN",
  GLOBAL_NOT_FOUND: "GLOBAL_NOT_FOUND",
  GLOBAL_VALIDATION_FAILED: "GLOBAL_VALIDATION_FAILED",
  GLOBAL_INTERNAL_ERROR: "GLOBAL_INTERNAL_ERROR",
};

function mapWsErrorToLifecycleCode(
  code: string | undefined,
): InstanceLifecycleErrorCode {
  return (code && LIFECYCLE_ERROR_MAP[code]) || "GLOBAL_INTERNAL_ERROR";
}

function coerceToInstanceSocketEvent(
  eventName: LobbyEventName,
  raw: unknown,
): InstanceSocketEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const instanceId = typeof obj.instanceId === "string" ? obj.instanceId : "";
  const at = typeof obj.at === "string" ? obj.at : new Date().toISOString();
  const eventSequence =
    typeof obj.eventSequence === "number" && obj.eventSequence > 0
      ? obj.eventSequence
      : Date.now();

  switch (eventName) {
    case INSTANCE_STARTED_EVENT:
    case INSTANCE_STARTED_ALT_EVENT:
      return {
        type: "instance_started",
        instanceId,
        at,
        eventSequence,
        status: "running",
      };
    case INSTANCE_CLOSED_EVENT:
    case INSTANCE_CLOSED_ALT_EVENT:
      return {
        type: "instance_closed",
        instanceId,
        at,
        eventSequence,
        status: "closed",
      };
    case COUNTDOWN_STARTED_EVENT:
    case COUNTDOWN_STARTED_ALT_EVENT: {
      const countdownStartedAt =
        typeof obj.countdownStartedAt === "string"
          ? obj.countdownStartedAt
          : at;
      return {
        type: "countdown_started",
        instanceId,
        at,
        eventSequence,
        status: "countdown",
        countdownStartedAt,
      };
    }
    case COUNTDOWN_CANCELLED_EVENT:
    case COUNTDOWN_CANCELLED_ALT_EVENT:
      return {
        type: "countdown_cancelled",
        instanceId,
        at,
        eventSequence,
        status: "open",
      };
    case INSTANCE_JOINED_EVENT:
    case INSTANCE_JOINED_ALT_EVENT:
    case PLAYER_JOINED_EVENT:
    case PLAYER_JOINED_ALT_EVENT: {
      const playerObj =
        obj.player && typeof obj.player === "object"
          ? (obj.player as Record<string, unknown>)
          : obj;
      const userId =
        typeof playerObj.userId === "string" && playerObj.userId
          ? playerObj.userId
          : typeof obj.userId === "string"
            ? obj.userId
            : "";
      if (userId === "") return null;
      return {
        type: "player_joined",
        instanceId,
        at,
        eventSequence,
        player: {
          id: userId,
          userId,
          username:
            typeof playerObj.username === "string"
              ? playerObj.username
              : "Player",
          displayName:
            typeof playerObj.displayName === "string"
              ? playerObj.displayName
              : typeof playerObj.username === "string"
                ? playerObj.username
                : "Player",
          avatarUrl:
            typeof playerObj.avatarUrl === "string"
              ? playerObj.avatarUrl
              : null,
          joinedAt:
            typeof playerObj.joinedAt === "string" ? playerObj.joinedAt : at,
          isCurrentUser: false,
          isHost: false,
        } as unknown as InstancePlayer,
      };
    }
    case INSTANCE_LEFT_EVENT:
    case INSTANCE_LEFT_ALT_EVENT:
    case PLAYER_LEFT_EVENT:
    case PLAYER_LEFT_ALT_EVENT: {
      const playerId =
        typeof obj.playerId === "string" && obj.playerId
          ? obj.playerId
          : typeof obj.userId === "string"
            ? obj.userId
            : "";
      if (playerId === "") return null;
      return {
        type: "player_left",
        instanceId,
        playerId,
        at,
        eventSequence,
      };
    }
    default:
      return null;
  }
}

interface SocketSubscriptionManager {
  joinedRooms: Set<string>;
  subscribers: Map<string, number>;
}

const socketStateMap = new WeakMap<object, SocketSubscriptionManager>();

function getSocketState(socket: object): SocketSubscriptionManager {
  let state = socketStateMap.get(socket);
  if (!state) {
    state = {
      joinedRooms: new Set(),
      subscribers: new Map(),
    };
    socketStateMap.set(socket, state);
  }
  return state;
}

export function useInstanceSocket(
  instanceId: string | null,
): UseInstanceSocketResult {
  const {
    socket,
    connectionState,
    isAuthenticated,
    isConnected,
    lastError,
    subscribe,
    dispatch,
  } = useInstanceNamespaceSocket<
    InstanceSocketEvent,
    InstanceLifecycleErrorCode
  >({
    mapErrorCode: mapWsErrorToLifecycleCode,
    onUnauthenticated: (activeSocket) => {
      if (activeSocket) {
        const state = getSocketState(activeSocket);
        state.joinedRooms.clear();
        state.subscribers.clear();
      }
    },
  });

  const joinedInstancesRef = useRef<Set<string>>(new Set());

  const emitJoin = useCallback(async (): Promise<void> => {
    if (instanceId !== null) {
      joinedInstancesRef.current.add(instanceId);
    }
    if (instanceId === null || !isAuthenticated || socket === null) {
      return;
    }
    const state = getSocketState(socket);
    if (state.joinedRooms.has(instanceId)) {
      return;
    }
    try {
      socket.emit(INSTANCE_JOIN_EVENT, { instanceId });
      state.joinedRooms.add(instanceId);
    } catch (cause: unknown) {
      throw normalizeSocketError(cause);
    }
  }, [isAuthenticated, instanceId, socket]);

  const emitLeave = useCallback(async (): Promise<void> => {
    if (instanceId === null || !joinedInstancesRef.current.has(instanceId)) {
      return;
    }
    joinedInstancesRef.current.delete(instanceId);
    if (!isAuthenticated || socket === null) {
      return;
    }
    const state = getSocketState(socket);
    if (!state.joinedRooms.has(instanceId)) {
      return;
    }
    try {
      socket.emit(EMIT_LEAVE_EVENT, { instanceId });
      state.joinedRooms.delete(instanceId);
      state.subscribers.set(instanceId, 0);
    } catch (cause: unknown) {
      throw normalizeSocketError(cause);
    }
  }, [isAuthenticated, instanceId, socket]);

  useEffect(() => {
    if (instanceId === null || !isAuthenticated || socket === null) {
      return;
    }

    const state = getSocketState(socket);
    const currentCount = state.subscribers.get(instanceId) ?? 0;
    state.subscribers.set(instanceId, currentCount + 1);

    if (isConnected) {
      void emitJoin();
    }

    return () => {
      const activeState = getSocketState(socket);
      const remaining = Math.max(
        0,
        (activeState.subscribers.get(instanceId) ?? 1) - 1,
      );
      activeState.subscribers.set(instanceId, remaining);

      if (remaining === 0) {
        activeState.joinedRooms.delete(instanceId);
      }
    };
  }, [instanceId, isAuthenticated, isConnected, socket, emitJoin]);

  useEffect(() => {
    if (!socket) return;

    const handleConnect = () => {
      const state = getSocketState(socket);
      state.joinedRooms.clear();
      if (instanceId !== null && isAuthenticated) {
        void emitJoin();
      }
    };

    const handleDisconnect = () => {
      const state = getSocketState(socket);
      state.joinedRooms.clear();
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
    };
  }, [socket, instanceId, isAuthenticated, emitJoin]);

  useEffect(() => {
    if (!isConnected && instanceId !== null && socket !== null) {
      const state = getSocketState(socket);
      state.joinedRooms.delete(instanceId);
    }
  }, [isConnected, instanceId, socket]);

  useEffect(() => {
    joinedInstancesRef.current.clear();
  }, [instanceId]);

  const buildHandler = useCallback(
    (eventName: LobbyEventName) => {
      return (raw: unknown) => {
        const typed = coerceToInstanceSocketEvent(eventName, raw);
        if (typed !== null) {
          dispatch(typed);
        }
      };
    },
    [dispatch],
  );

  const eventOptions = { enabled: isConnected };

  useRealtimeEvent(socket, isConnected ? INSTANCE_JOINED_EVENT : null, buildHandler(INSTANCE_JOINED_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? INSTANCE_JOINED_ALT_EVENT : null, buildHandler(INSTANCE_JOINED_ALT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? INSTANCE_LEFT_EVENT : null, buildHandler(INSTANCE_LEFT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? INSTANCE_LEFT_ALT_EVENT : null, buildHandler(INSTANCE_LEFT_ALT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? INSTANCE_STARTED_EVENT : null, buildHandler(INSTANCE_STARTED_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? INSTANCE_STARTED_ALT_EVENT : null, buildHandler(INSTANCE_STARTED_ALT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? INSTANCE_CLOSED_EVENT : null, buildHandler(INSTANCE_CLOSED_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? INSTANCE_CLOSED_ALT_EVENT : null, buildHandler(INSTANCE_CLOSED_ALT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? PLAYER_JOINED_EVENT : null, buildHandler(PLAYER_JOINED_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? PLAYER_JOINED_ALT_EVENT : null, buildHandler(PLAYER_JOINED_ALT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? PLAYER_LEFT_EVENT : null, buildHandler(PLAYER_LEFT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? PLAYER_LEFT_ALT_EVENT : null, buildHandler(PLAYER_LEFT_ALT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? COUNTDOWN_STARTED_EVENT : null, buildHandler(COUNTDOWN_STARTED_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? COUNTDOWN_STARTED_ALT_EVENT : null, buildHandler(COUNTDOWN_STARTED_ALT_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? COUNTDOWN_CANCELLED_EVENT : null, buildHandler(COUNTDOWN_CANCELLED_EVENT), eventOptions);
  useRealtimeEvent(socket, isConnected ? COUNTDOWN_CANCELLED_ALT_EVENT : null, buildHandler(COUNTDOWN_CANCELLED_ALT_EVENT), eventOptions);

  return {
    connectionState,
    lastError,
    subscribe,
    emitJoin,
    emitLeave,
  };
}
