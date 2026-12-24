"use client";

import { useMemo } from "react";

import { revokeOtherSessions as defaultRevokeOtherSessions } from "@/features/auth/services/auth.service";

import { useConfirmedSessionAction } from "./_auth-hook-helpers";

import type { ApiError, SessionManagementResultDto } from "@/lib/api";
import type { SessionErrorClassification } from "@/features/auth/errors/auth-errors";

export type UseRevokeOtherSessionsStatus =
  | "idle"
  | "pending"
  | "success"
  | "error";

export interface UseRevokeOtherSessionsError {
  classification: SessionErrorClassification;
  cause: ApiError | unknown;
}

export interface RevokeOthersArgs {
  confirmed: boolean;
}

export interface UseRevokeOtherSessionsResult {
  requiresConfirmation: boolean;
  status: UseRevokeOtherSessionsStatus;
  error: UseRevokeOtherSessionsError | null;
  revokeOthers: (args?: RevokeOthersArgs) => Promise<void>;
  cancelConfirmation: () => void;
  reset: () => void;
}

export interface UseRevokeOtherSessionsDeps {
  revokeOtherSessions: () => Promise<SessionManagementResultDto>;
}

export const defaultRevokeOtherSessionsDeps: UseRevokeOtherSessionsDeps = {
  revokeOtherSessions: defaultRevokeOtherSessions,
};

export interface UseRevokeOtherSessionsOptions {
  listOps: {
    revalidate: () => Promise<void>;
  };
  deps?: UseRevokeOtherSessionsDeps;
}

export function useRevokeOtherSessions(
  options: UseRevokeOtherSessionsOptions,
): UseRevokeOtherSessionsResult {
  const deps = options.deps ?? defaultRevokeOtherSessionsDeps;

  const {
    requiresConfirmation,
    status,
    error,
    execute,
    cancelConfirmation,
    reset,
  } = useConfirmedSessionAction({
    target: "revoke-others",
    run: async () => {
      await deps.revokeOtherSessions();
      await options.listOps.revalidate();
    },
    onAfterError: () => options.listOps.revalidate(),
  });

  return useMemo(
    () => ({
      requiresConfirmation,
      status,
      error,
      revokeOthers: execute,
      cancelConfirmation,
      reset,
    }),
    [requiresConfirmation, status, error, execute, cancelConfirmation, reset],
  );
}
