"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { logoutAll as defaultLogoutAll } from "@/features/auth/services/auth.service";
import { useClearUser } from "@/features/users/store/user-store";

import { useConfirmedSessionAction } from "./_auth-hook-helpers";

import type { ApiError } from "@/lib/api";
import type { SessionErrorClassification } from "@/features/auth/errors/auth-errors";

export type UseLogoutAllStatus = "idle" | "pending" | "success" | "error";

export interface UseLogoutAllError {
  classification: SessionErrorClassification;
  cause: ApiError | unknown;
}

export interface LogoutAllArgs {
  confirmed: boolean;
}

export interface UseLogoutAllResult {
  requiresConfirmation: boolean;
  status: UseLogoutAllStatus;
  error: UseLogoutAllError | null;
  logoutAll: (args?: LogoutAllArgs) => Promise<void>;
  cancelConfirmation: () => void;
  reset: () => void;
}

export interface UseLogoutAllDeps {
  logoutAll: () => Promise<unknown>;
}

export const defaultLogoutAllDeps: UseLogoutAllDeps = {
  logoutAll: defaultLogoutAll,
};

export function useLogoutAll(
  deps: UseLogoutAllDeps = defaultLogoutAllDeps,
): UseLogoutAllResult {
  const router = useRouter();
  const clearUser = useClearUser();
  const { setAuthenticated } = useAuthState();

  const {
    requiresConfirmation,
    status,
    error,
    execute,
    cancelConfirmation,
    reset,
  } = useConfirmedSessionAction({
    target: "logout-all",
    run: async () => {
      await deps.logoutAll();
      clearUser();
      setAuthenticated(false);
    },
    onAfterSuccess: () => {
      router.push("/login");
    },
    onAfterError: () => {
      clearUser();
      setAuthenticated(false);
      router.push("/login");
    },
  });

  return useMemo(
    () => ({
      requiresConfirmation,
      status,
      error,
      logoutAll: execute,
      cancelConfirmation,
      reset,
    }),
    [requiresConfirmation, status, error, execute, cancelConfirmation, reset],
  );
}
