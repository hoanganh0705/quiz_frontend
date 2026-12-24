"use client";

import { useCallback, useRef, useState } from "react";

import { mapPasswordError } from "@/features/auth/errors/auth-errors";
import { passwordPolicySchema } from "@/features/auth/forms/schemas/password.schema";
import {
  changePassword as defaultChangePassword,
  revalidateAfterPasswordChange as defaultRevalidateAfterPasswordChange,
} from "@/features/auth/services/auth.service";
import { getPasswordStrength } from "@/features/auth/utils/password-strength";

import { classifyPasswordError } from "./_auth-hook-helpers";

import type {
  AccountSecurityDto,
  ApiError,
  ChangePasswordResponseDto,
  SessionListResponseDto,
} from "@/lib/api";
import type { PasswordErrorClassification } from "@/features/auth/errors/auth-errors";
import type { PasswordStrengthResult } from "@/features/auth/utils/password-strength";

export type UseChangePasswordStatus = "idle" | "pending" | "success" | "error";

export type ChangePasswordFieldName =
  | "currentPassword"
  | "newPassword"
  | "confirmPassword";

export type ChangePasswordFieldErrorKey =
  | "invalidCurrent"
  | "reuse"
  | "mismatch"
  | "weak"
  | "equalToCurrent"
  | "required"
  | "tooShort";

export interface ChangePasswordFieldErrors {
  currentPassword?: ChangePasswordFieldErrorKey;
  newPassword?: ChangePasswordFieldErrorKey;
  confirmPassword?: ChangePasswordFieldErrorKey;
}

export interface UseChangePasswordError {
  classification: PasswordErrorClassification;
  fieldErrors: ChangePasswordFieldErrors;
  cause: ApiError | unknown;
}

export interface UseChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordClientCheck {
  strength: PasswordStrengthResult;
}

export interface UseChangePasswordResult {
  status: UseChangePasswordStatus;
  error: UseChangePasswordError | null;
  result: ChangePasswordResponseDto | null;
  change: (
    input: UseChangePasswordInput,
  ) => Promise<ChangePasswordClientCheck | null>;
  reset: () => void;
}

export interface UseChangePasswordDeps {
  changePassword: (dto: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<ChangePasswordResponseDto>;
  revalidateAfterPasswordChange: () => Promise<{
    dashboard: AccountSecurityDto;
    sessions: SessionListResponseDto;
  }>;
  revalidateDashboard: (next: AccountSecurityDto) => void;
  revalidateSessions: (next: SessionListResponseDto) => void;
}

export const defaultChangePasswordDeps: UseChangePasswordDeps = {
  changePassword: defaultChangePassword,
  revalidateAfterPasswordChange: defaultRevalidateAfterPasswordChange,
  revalidateDashboard: () => {
    /* wired by page */
  },
  revalidateSessions: () => {
    /* wired by page */
  },
};

function fieldErrorsFromClassification(
  classification: PasswordErrorClassification,
): ChangePasswordFieldErrors {
  switch (classification.kind) {
    case "invalid_current":
      return { currentPassword: "invalidCurrent" };
    case "reuse":
      return { newPassword: "reuse" };
    case "validation":
      return { newPassword: "weak" };
    case "auth_terminal":
    case "conflict":
    case "retryable":
      return {};
  }
}

const initialState: Omit<UseChangePasswordResult, "change" | "reset"> = {
  status: "idle",
  error: null,
  result: null,
};

export function useChangePassword(
  deps: UseChangePasswordDeps = defaultChangePasswordDeps,
): UseChangePasswordResult {
  const [state, setState] =
    useState<Omit<UseChangePasswordResult, "change" | "reset">>(initialState);
  const inFlightRef = useRef<Promise<ChangePasswordResponseDto | null> | null>(
    null,
  );

  const change = useCallback(
    async (
      input: UseChangePasswordInput,
    ): Promise<ChangePasswordClientCheck | null> => {
      const { currentPassword, newPassword, confirmPassword } = input;
      const strength = getPasswordStrength(newPassword);

      const failClientCheck = (
        fieldErrors: ChangePasswordFieldErrors,
      ): ChangePasswordClientCheck => {
        setState({
          status: "error",
          error: {
            classification: mapPasswordError({ code: "", status: 400 }),
            fieldErrors,
            cause: null,
          },
          result: null,
        });
        return { strength };
      };

      if (confirmPassword !== newPassword) {
        return failClientCheck({ confirmPassword: "mismatch" });
      }
      if (currentPassword === newPassword) {
        return failClientCheck({ newPassword: "equalToCurrent" });
      }
      if (!passwordPolicySchema.safeParse(newPassword).success || strength.score < 2) {
        return failClientCheck({
          newPassword: newPassword.length < 8 ? "tooShort" : "weak",
        });
      }

      if (inFlightRef.current) {
        return inFlightRef.current.then(() => null);
      }

      setState({ status: "pending", error: null, result: null });

      const promise = (async (): Promise<ChangePasswordResponseDto | null> => {
        try {
          const response = await deps.changePassword({
            currentPassword,
            newPassword,
          });

          try {
            const revalidated = await deps.revalidateAfterPasswordChange();
            deps.revalidateDashboard(revalidated.dashboard);
            deps.revalidateSessions(revalidated.sessions);
          } catch {
            // Revalidation failure is intentionally not folded into `error`.
          }

          setState({ status: "success", error: null, result: response });
          return response;
        } catch (cause: unknown) {
          const classification = classifyPasswordError(cause);
          setState({
            status: "error",
            error: {
              classification,
              fieldErrors: fieldErrorsFromClassification(classification),
              cause,
            },
            result: null,
          });
          return null;
        } finally {
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = promise;
      return promise.then(() => ({ strength }));
    },
    [deps],
  );

  const reset = useCallback((): void => {
    setState(initialState);
    inFlightRef.current = null;
  }, []);

  return { ...state, change, reset };
}
