"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ApiError, coerceToApiError, isApiError } from "@/lib/api";
import {
  INSTANCES_NAMESPACE,
  decodeWsError,
  useSocket,
} from "@/lib/realtime";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";

import type { InstanceSocketConnectionState } from "@/features/instances/types/instance.types";
import type { UseSocketReturn } from "@/lib/realtime";
import type { Dispatch, SetStateAction } from "react";

export const INSTANCE_JOIN_EVENT = "join_instance" as const;

export function mapSocketConnectionState(
  state: UseSocketReturn["connectionState"],
): InstanceSocketConnectionState {
  switch (state) {
    case "idle":
      return "idle";
    case "connecting":
      return "connecting";
    case "connected":
      return "connected";
    case "reconnecting":
      return "reconnecting";
    case "disconnected":
      return "disconnected";
    case "auth_required":
      return "auth_failed";
    default:
      return "idle";
  }
}

export function normalizeSocketError(cause: unknown): ApiError {
  if (isApiError(cause)) {
    return cause;
  }
  return coerceToApiError(cause);
}

export interface UseInstanceNamespaceSocketOptions<TErrorCode extends string> {
  mapErrorCode: (code: string | undefined) => TErrorCode;
  onUnauthenticated?: (socket: UseSocketReturn["socket"]) => void;
}

export interface UseInstanceNamespaceSocketResult<TEvent> {
  socket: UseSocketReturn["socket"];
  rawConnectionState: UseSocketReturn["connectionState"];
  connectionState: InstanceSocketConnectionState;
  isAuthenticated: boolean;
  isConnected: boolean;
  lastError: ApiError | null;
  setConnectError: Dispatch<SetStateAction<ApiError | null>>;
  subscribe: (handler: (event: TEvent) => void) => () => void;
  dispatch: (event: TEvent) => void;
  disconnect: UseSocketReturn["disconnect"];
}

export function useInstanceNamespaceSocket<TEvent, TErrorCode extends string>({
  mapErrorCode,
  onUnauthenticated,
}: UseInstanceNamespaceSocketOptions<TErrorCode>): UseInstanceNamespaceSocketResult<TEvent> {
  const { isAuthenticated } = useAuthSession();

  const { socket, connectionState, error, disconnect } = useSocket(
    INSTANCES_NAMESPACE,
    {
      autoConnect: isAuthenticated,
      enabled: isAuthenticated,
    },
  );

  const [connectError, setConnectError] = useState<ApiError | null>(null);
  const subscribersRef = useRef<Set<(event: TEvent) => void>>(new Set());
  const onUnauthenticatedRef = useRef(onUnauthenticated);

  useEffect(() => {
    onUnauthenticatedRef.current = onUnauthenticated;
  }, [onUnauthenticated]);

  const dispatch = useCallback((event: TEvent) => {
    subscribersRef.current.forEach((handler) => {
      try {
        handler(event);
      } catch {
        // Subscriber errors are isolated — one bad handler does not
        // starve the others.
      }
    });
  }, []);

  const subscribe = useCallback((handler: (event: TEvent) => void) => {
    subscribersRef.current.add(handler);
    return () => {
      subscribersRef.current.delete(handler);
    };
  }, []);

  const lastError = useMemo<ApiError | null>(() => {
    const source = connectError ?? error;
    if (source === null) return null;
    return ApiError.fromInput({
      status: 0,
      code: mapErrorCode(source.code),
      message: source.message ?? "Socket error",
    });
  }, [error, connectError, mapErrorCode]);

  useEffect(() => {
    if (!isAuthenticated) {
      onUnauthenticatedRef.current?.(socket);
      disconnect();
    }
  }, [isAuthenticated, socket, disconnect]);

  useEffect(() => {
    if (socket === null) return;
    const handler = (raw: unknown) => {
      const decoded = decodeWsError(raw);
      setConnectError(
        ApiError.fromInput({
          status: 0,
          code: mapErrorCode(decoded.code),
          message: decoded.message ?? "Connection error",
        }),
      );
    };
    socket.on("connect_error", handler);
    return () => {
      socket.off("connect_error", handler);
    };
  }, [socket, mapErrorCode]);

  return {
    socket,
    rawConnectionState: connectionState,
    connectionState: mapSocketConnectionState(connectionState),
    isAuthenticated,
    isConnected: connectionState === "connected",
    lastError,
    setConnectError,
    subscribe,
    dispatch,
    disconnect,
  };
}
