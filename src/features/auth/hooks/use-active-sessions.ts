"use client";

import { useCallback, useMemo } from "react";

import { getActiveSessions } from "@/features/auth/services/auth.service";

import { useDeduplicatedFetch } from "./_auth-hook-helpers";

import type {
  ApiError,
  SessionListItemDto,
  SessionListResponseDto,
} from "@/lib/api";

export type ActiveSessionsStatus = "idle" | "loading" | "success" | "error";

export type SessionsUpdater = (
  current: SessionListItemDto[],
) => SessionListItemDto[];

export interface UseActiveSessionsResult {
  sessions: SessionListItemDto[];
  status: ActiveSessionsStatus;
  error: ApiError | null;
  currentSessionId: string | null;
  revalidate: () => Promise<void>;
  mutate: (updater: SessionsUpdater) => void;
}

export interface UseActiveSessionsDeps {
  fetchActiveSessions: () => Promise<SessionListResponseDto>;
}

export const defaultActiveSessionsDeps: UseActiveSessionsDeps = {
  fetchActiveSessions: getActiveSessions,
};

const EMPTY_SESSIONS: SessionListItemDto[] = [];

function normalize(sessions: SessionListItemDto[]): SessionListItemDto[] {
  if (sessions.length <= 1) return sessions;
  return [
    ...sessions.filter((s) => s.isCurrentSession),
    ...sessions.filter((s) => !s.isCurrentSession),
  ];
}

export function useActiveSessions(
  deps: UseActiveSessionsDeps = defaultActiveSessionsDeps,
): UseActiveSessionsResult {
  const fetchSessions = useCallback(async () => {
    const response = await deps.fetchActiveSessions();
    return normalize(response.sessions ?? []);
  }, [deps]);

  const {
    data: sessions,
    status,
    error,
    refetch: revalidate,
    setData,
  } = useDeduplicatedFetch<SessionListItemDto[]>(fetchSessions, EMPTY_SESSIONS);

  const mutate = useCallback(
    (updater: SessionsUpdater): void => {
      setData((current) => normalize(updater(current)));
    },
    [setData],
  );

  const currentSessionId = useMemo(
    () => sessions.find((s) => s.isCurrentSession)?.sessionId ?? null,
    [sessions],
  );

  return {
    sessions,
    status,
    error,
    currentSessionId,
    revalidate,
    mutate,
  };
}
