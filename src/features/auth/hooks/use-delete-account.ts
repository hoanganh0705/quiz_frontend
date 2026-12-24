"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { ApiError } from "@/lib/api/core/ApiError";

import {
  isAuthTerminalDeletionError,
  isDeletionConflict,
  isDeletionNotFound,
  isDeletionUncertain,
  isDeletionValidation,
  isInvalidCurrentPasswordDeletion,
  mapDeletionError,
} from "@/features/auth/errors/auth-errors";
import {
  clearSensitiveDeletionFormValues,
  runDeletionFinalization,
} from "@/features/auth/lifecycle/deletion-finalization";
import { revalidateAccountExists } from "@/features/auth/lifecycle/deletion-revalidation";
import { deleteAccount as defaultDeleteAccount } from "@/features/auth/services/auth.service";
import {
  initialDeletionState,
  isTerminalDeletionState,
} from "@/features/auth/types/deletion-state";

import type { DeleteAccountResponseDto } from "@/lib/api";
import type { DeletionErrorClassification } from "@/features/auth/errors/auth-errors";
import type { DeletionFormSetters } from "@/features/auth/lifecycle/deletion-finalization";
import type { DeletionAccountExistence } from "@/features/auth/lifecycle/deletion-revalidation";
import type {
  DeletionState,
  DeletionStateError,
} from "@/features/auth/types/deletion-state";

export const DELETION_INTENT_TOKEN = "DELETE" as const;

export type UseDeleteAccountSubmitResult =
  | { kind: "success"; message: string }
  | { kind: "invalid_current"; cause: ApiError | unknown }
  | { kind: "conflict"; cause: ApiError | unknown }
  | { kind: "uncertain"; cause: ApiError | unknown }
  | { kind: "auth_terminal"; cause: ApiError | unknown }
  | {
      kind: "validation";
      cause: ApiError | unknown;
      validationMessages: string[];
    }
  | { kind: "already_deleted"; cause?: ApiError | unknown }
  | {
      kind: "rejected_local";
      reason: "empty_password" | "intent_mismatch" | "requires_revalidation";
    }
  | { kind: "deduped" };

export interface UseDeleteAccountResult {
  state: DeletionState;
  submit: (
    password: string,
    typedConfirmation: string,
  ) => Promise<UseDeleteAccountSubmitResult>;
  revalidate: () => Promise<DeletionAccountExistence | null>;
  reset: (formSetters?: Partial<DeletionFormSetters>) => void;
}

export interface UseDeleteAccountDeps {
  deleteAccount?: (dto: {
    password: string;
  }) => Promise<DeleteAccountResponseDto>;
  finalize?: () => Promise<{ alreadyFinalized: boolean }>;
  revalidateAccountExists?: typeof revalidateAccountExists;
}

export const defaultDeleteAccountDeps: UseDeleteAccountDeps = {
  deleteAccount: defaultDeleteAccount,
  finalize: async () => {
    const result = await runDeletionFinalization();
    return { alreadyFinalized: result.alreadyFinalized };
  },
  revalidateAccountExists,
};

function toDeletionStateError(cause: unknown): DeletionStateError {
  if (cause instanceof ApiError) {
    return {
      classification: mapDeletionError({
        code: String(cause.code ?? ""),
        status: Number(cause.status ?? 0),
        validationMessages: Array.isArray(cause.validationMessages)
          ? cause.validationMessages
          : [],
      }),
      cause,
    };
  }
  return {
    classification: mapDeletionError({ code: "", status: 0 }),
    cause,
  };
}

export function useDeleteAccount(
  deps: UseDeleteAccountDeps = defaultDeleteAccountDeps,
): UseDeleteAccountResult {
  const [state, setState] = useState<DeletionState>(initialDeletionState);

  const resolvedDeps: Required<UseDeleteAccountDeps> = useMemo(
    () => ({
      deleteAccount:
        deps.deleteAccount ?? defaultDeleteAccountDeps.deleteAccount!,
      finalize: deps.finalize ?? defaultDeleteAccountDeps.finalize!,
      revalidateAccountExists:
        deps.revalidateAccountExists ??
        defaultDeleteAccountDeps.revalidateAccountExists!,
    }),
    [deps],
  );

  const inFlightRef = useRef<Promise<UseDeleteAccountSubmitResult> | null>(
    null,
  );

  const runCleanupAndComplete = useCallback(
    async (
      lastRevalidation: DeletionAccountExistence | null,
      swallowFinalizeError: boolean,
    ) => {
      setState({
        kind: "cleanup",
        isFinalized: false,
        error: null,
        lastRevalidation,
      });
      if (swallowFinalizeError) {
        try {
          await resolvedDeps.finalize();
        } catch {
          // Best-effort cleanup; backend already committed deletion.
        }
      } else {
        await resolvedDeps.finalize();
      }
      setState({
        kind: "completed",
        isFinalized: true,
        error: null,
        lastRevalidation,
      });
    },
    [resolvedDeps],
  );

  const submit = useCallback(
    async (
      password: string,
      typedConfirmation: string,
    ): Promise<UseDeleteAccountSubmitResult> => {
      if (inFlightRef.current) return inFlightRef.current;
      if (isTerminalDeletionState(state)) return { kind: "deduped" };

      const rejectLocal = (
        reason: "empty_password" | "intent_mismatch",
      ): UseDeleteAccountSubmitResult => {
        setState((prev) =>
          prev.kind !== "idle"
            ? prev
            : {
                ...prev,
                error: {
                  classification: mapDeletionError({ code: "", status: 0 }),
                  cause: null,
                },
              },
        );
        return { kind: "rejected_local", reason };
      };

      if (password.length === 0) return rejectLocal("empty_password");
      if (typedConfirmation !== DELETION_INTENT_TOKEN) {
        return rejectLocal("intent_mismatch");
      }

      if (
        (state.kind === "idle" || state.kind === "uncertain") &&
        state.error !== null &&
        (isDeletionUncertain(state.error.classification) ||
          isDeletionConflict(state.error.classification)) &&
        state.lastRevalidation === null
      ) {
        return { kind: "rejected_local", reason: "requires_revalidation" };
      }

      const inFlight = (async (): Promise<UseDeleteAccountSubmitResult> => {
        setState((prev) => ({
          kind: "pending",
          inFlight: Promise.resolve(undefined),
          error: null,
          lastRevalidation: prev.kind === "idle" ? prev.lastRevalidation : null,
        }));

        let response: DeleteAccountResponseDto;
        try {
          response = await resolvedDeps.deleteAccount({ password });
        } catch (cause: unknown) {
          const error = toDeletionStateError(cause);
          const c = error.classification;

          if (isDeletionNotFound(c)) {
            await runCleanupAndComplete(null, false);
            return { kind: "already_deleted", cause };
          }

          if (isInvalidCurrentPasswordDeletion(c) || isDeletionValidation(c)) {
            setState((prev) => ({
              kind: "idle",
              error,
              lastRevalidation:
                prev.kind === "pending" ? null : prev.lastRevalidation,
            }));
            return isDeletionValidation(c)
              ? {
                  kind: "validation",
                  cause,
                  validationMessages: c.validationMessages,
                }
              : { kind: "invalid_current", cause };
          }

          if (isAuthTerminalDeletionError(c)) {
            setState((prev) => ({
              kind: "uncertain",
              error,
              lastRevalidation:
                prev.kind === "pending" ? null : prev.lastRevalidation,
            }));
            return { kind: "auth_terminal", cause };
          }

          setState({ kind: "uncertain", error, lastRevalidation: null });
          return {
            kind: isDeletionConflict(c) ? "conflict" : "uncertain",
            cause,
          };
        }

        await runCleanupAndComplete(null, true);
        return { kind: "success", message: response.message };
      })();

      inFlightRef.current = inFlight;
      try {
        return await inFlight;
      } finally {
        if (inFlightRef.current === inFlight) {
          inFlightRef.current = null;
        }
      }
    },
    [resolvedDeps, runCleanupAndComplete, state],
  );

  const revalidate =
    useCallback(async (): Promise<DeletionAccountExistence | null> => {
      const result = await resolvedDeps.revalidateAccountExists();
      const outcome: DeletionAccountExistence =
        result.kind === "error" ? "unknown" : result.outcome;

      setState((prev) =>
        prev.kind === "idle" || prev.kind === "uncertain"
          ? { ...prev, lastRevalidation: outcome }
          : prev,
      );

      if (outcome === "already_deleted") {
        await runCleanupAndComplete("already_deleted", true);
      }

      return outcome;
    }, [resolvedDeps, runCleanupAndComplete]);

  const reset = useCallback(
    (formSetters?: Partial<DeletionFormSetters>): void => {
      if (formSetters) {
        clearSensitiveDeletionFormValues(formSetters);
      }
      setState(initialDeletionState);
      inFlightRef.current = null;
    },
    [],
  );

  return useMemo(
    () => ({ state, submit, revalidate, reset }),
    [state, submit, revalidate, reset],
  );
}

export type { DeletionErrorClassification };
