"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  revokeCurrentSession as defaultRevokeCurrentSession,
  revokeSession as defaultRevokeSession,
} from "@/features/auth/services/auth.service";

import { classifySessionError } from "./_auth-hook-helpers";

import type {
  ApiError,
  SessionListItemDto,
  SessionManagementResultDto,
} from "@/lib/api";
import type { SessionErrorClassification } from "@/features/auth/errors/auth-errors";
import type { RevokeCurrentSessionResult } from "@/features/auth/services/auth.service";

export type UseRevokeSessionStatus = "idle" | "pending" | "success" | "error";

export interface UseRevokeSessionError {
  classification: SessionErrorClassification;
  cause: ApiError | unknown;
}

export interface UseRevokeSessionResult {
  status: UseRevokeSessionStatus;
  error: UseRevokeSessionError | null;
  revoke: () => Promise<void>;
}

export interface UseRevokeSessionOptions {
  sessionId: string;
  isCurrentSession: boolean;
  session: SessionListItemDto;
  deps?: UseRevokeSessionDeps;
  listOps: {
    mutate: (
      updater: (current: SessionListItemDto[]) => SessionListItemDto[],
    ) => void;
    revalidate: () => Promise<void>;
  };
}

export interface UseRevokeSessionDeps {
  revokeSession: (sessionId: string) => Promise<SessionManagementResultDto>;
  revokeCurrentSession: (
    sessionId: string,
  ) => Promise<RevokeCurrentSessionResult>;
}

export const defaultRevokeSessionDeps: UseRevokeSessionDeps = {
  revokeSession: defaultRevokeSession,
  revokeCurrentSession: defaultRevokeCurrentSession,
};

function makeRestoreUpdater(
  removed: SessionListItemDto,
): (current: SessionListItemDto[]) => SessionListItemDto[] {
  return (current) =>
    current.some((s) => s.sessionId === removed.sessionId)
      ? current
      : [...current, removed];
}

export function useRevokeSession(
  options: UseRevokeSessionOptions,
): UseRevokeSessionResult {
  const router = useRouter();
  const [status, setStatus] = useState<UseRevokeSessionStatus>("idle");
  const [error, setError] = useState<UseRevokeSessionError | null>(null);

  const deps = options.deps ?? defaultRevokeSessionDeps;
  const inFlightRef = useRef<Promise<void> | null>(null);
  const target: "self" | "other" = options.isCurrentSession ? "self" : "other";

  const revoke = useCallback(async (): Promise<void> => {
    if (inFlightRef.current) return inFlightRef.current;

    setStatus("pending");
    setError(null);

    const removed = options.session;
    options.listOps.mutate((current) =>
      current.filter((s) => s.sessionId !== removed.sessionId),
    );

    const failCurrent = (cause: unknown) => {
      options.listOps.mutate(makeRestoreUpdater(removed));
      const sessionErr = classifySessionError(cause, target);
      setError(sessionErr);
      setStatus("error");
      if (sessionErr.classification.kind === "current_revoked") {
        router.push("/login");
      }
    };

    const promise = (async (): Promise<void> => {
      try {
        if (options.isCurrentSession) {
          try {
            const result = await deps.revokeCurrentSession(removed.sessionId);
            if (result.kind === "success") {
              setStatus("success");
              router.push("/login");
            } else {
              failCurrent(result.error);
            }
          } catch (cause: unknown) {
            failCurrent(cause);
          }
          return;
        }

        try {
          await deps.revokeSession(removed.sessionId);
          await options.listOps.revalidate();
          setStatus("success");
        } catch (cause: unknown) {
          options.listOps.mutate(makeRestoreUpdater(removed));
          const sessionErr = classifySessionError(cause, target);

          if (sessionErr.classification.kind === "already_revoked") {
            await options.listOps.revalidate();
            setStatus("success");
            return;
          }

          setError(sessionErr);
          setStatus("error");
        }
      } finally {
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = promise;
    return promise;
  }, [options, deps, target, router]);

  return useMemo(() => ({ status, error, revoke }), [status, error, revoke]);
}
