"use client";

import { memo, useCallback, useEffect, useId, useRef, useState } from "react";

import { Loader2, RefreshCw } from "lucide-react";

import { useChangePassword } from "@/features/auth/hooks/use-change-password";

import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { InlineError } from "@/components/ui/loading-states/ErrorState";

import { cn } from "@/shared/utils/merge-class-names";

import { ChangePasswordSuccessBanner } from "./change-password-success-banner";
import { PasswordInput } from "./password-input";
import { PasswordStrengthMeter } from "./password-strength-meter";

import type {
  ChangePasswordFieldErrors,
  UseChangePasswordDeps,
} from "@/features/auth/hooks/use-change-password";

export interface ChangePasswordCardProps {
  hookDeps?: UseChangePasswordDeps;
  onCollapseAfterSuccess?: () => void;
}

type FieldName = "currentPassword" | "newPassword" | "confirmPassword";

const FIELD_ERROR_MESSAGES: Record<string, string> = {
  invalidCurrent: "Current password is incorrect",
  reuse: "Choose a password you haven’t used before",
  mismatch: "Passwords do not match",
  weak: "Choose a stronger password",
  equalToCurrent:
    "Your new password must be different from your current password",
  required: "This field is required",
  tooShort: "Use at least 8 characters",
};

function ChangePasswordCardInner({
  hookDeps,
  onCollapseAfterSuccess,
}: ChangePasswordCardProps) {
  const currentFieldId = useId();
  const newFieldId = useId();
  const confirmFieldId = useId();

  const { change, status, error, reset } = useChangePassword(hookDeps);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showSuccess, setShowSuccess] = useState(false);
  const collapseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const serverFieldErrors: ChangePasswordFieldErrors | undefined =
    error && "fieldErrors" in error
      ? (error.fieldErrors as ChangePasswordFieldErrors)
      : undefined;

  const currentKind = error?.classification.kind ?? null;
  useEffect(() => {
    if (currentKind === "invalid_current") {
      setCurrentPassword("");
    }
  }, [currentKind]);

  useEffect(() => {
    if (status === "success" && !showSuccess) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowSuccess(true);
      reset();

      if (onCollapseAfterSuccess && collapseTimerRef.current === null) {
        collapseTimerRef.current = setTimeout(() => {
          collapseTimerRef.current = null;
          onCollapseAfterSuccess();
        }, 3000);
      }
    }
    return () => {
      if (collapseTimerRef.current !== null) {
        clearTimeout(collapseTimerRef.current);
        collapseTimerRef.current = null;
      }
    };
  }, [status, showSuccess, reset, onCollapseAfterSuccess]);

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>): void => {
      e.preventDefault();
      if (status === "pending") return;
      if (!currentPassword || !newPassword || !confirmPassword) return;
      void change({ currentPassword, newPassword, confirmPassword });
    },
    [change, currentPassword, newPassword, confirmPassword, status],
  );

  const handleCancel = useCallback((): void => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    reset();
  }, [reset]);

  const handleDismissSuccess = useCallback((): void => {
    setShowSuccess(false);
  }, []);

  const handleRetry = useCallback((): void => {
    if (status === "pending") return;
    if (!currentPassword || !newPassword || !confirmPassword) return;
    void change({ currentPassword, newPassword, confirmPassword });
  }, [change, currentPassword, newPassword, confirmPassword, status]);

  const errorFor = (field: FieldName): string | null => {
    const err = serverFieldErrors?.[field];
    return err ? (FIELD_ERROR_MESSAGES[err] ?? err) : null;
  };

  const showStrengthMeter = newPassword.length > 0;
  const submitDisabled =
    status === "pending" ||
    !currentPassword ||
    !newPassword ||
    !confirmPassword;

  const currentFieldError = errorFor("currentPassword");
  const newFieldError = errorFor("newPassword");
  const confirmFieldError = errorFor("confirmPassword");

  const classificationKind = error?.classification.kind;
  const bannerCopy =
    classificationKind === "conflict"
      ? "This account cannot change its password here. Use the recovery link below to set one up."
      : classificationKind === "auth_terminal"
        ? "Your session has expired. Please sign in again."
        : classificationKind === "retryable"
          ? "We could not change your password. Please try again."
          : null;

  return (
    <Card
      data-testid="change-password-card"
      data-status={status}
      className="mt-6"
    >
      <CardHeader>
        <CardTitle className="text-xl">Change password</CardTitle>
        <CardDescription>
          Choose a new password for your account. You will stay signed in on
          this device, but every other session will be signed out.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {showSuccess && (
          <div className="mb-6" data-testid="change-password-success-slot">
            <ChangePasswordSuccessBanner onDismiss={handleDismissSuccess} />
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
          aria-busy={status === "pending"}
          data-testid="change-password-form"
        >
          <div className="space-y-2">
            <Label htmlFor={currentFieldId} className="text-sm font-medium">
              Current password
            </Label>
            <PasswordInput
              id={currentFieldId}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter your current password"
              disabled={status === "pending"}
              aria-invalid={Boolean(currentFieldError)}
              aria-describedby={
                currentFieldError ? `${currentFieldId}-error` : undefined
              }
              toggleTestId="change-password-current-reveal"
              iconClassName="w-4 h-4"
              toggleClassName="right-2"
              className={cn(
                "pr-10",
                currentFieldError &&
                  "border-destructive focus-visible:border-destructive",
              )}
            />
            {currentFieldError && (
              <p
                id={`${currentFieldId}-error`}
                className="text-sm text-destructive"
                role="alert"
                data-testid="change-password-current-error"
              >
                {currentFieldError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={newFieldId} className="text-sm font-medium">
              New password
            </Label>
            <PasswordInput
              id={newFieldId}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter a new password"
              disabled={status === "pending"}
              aria-invalid={Boolean(newFieldError)}
              aria-describedby={
                newFieldError ? `${newFieldId}-error` : undefined
              }
              toggleTestId="change-password-new-reveal"
              iconClassName="w-4 h-4"
              toggleClassName="right-2"
              className={cn(
                "pr-10",
                newFieldError &&
                  "border-destructive focus-visible:border-destructive",
              )}
            />
            {newFieldError && (
              <p
                id={`${newFieldId}-error`}
                className="text-sm text-destructive"
                role="alert"
                data-testid="change-password-new-error"
              >
                {newFieldError}
              </p>
            )}
            {showStrengthMeter && (
              <PasswordStrengthMeter
                password={newPassword}
                className="mt-2"
                testId="change-password-strength"
                labelTestId="change-password-strength-label"
                heading="Password strength"
                requirementsCopy="Use at least 8 characters, with uppercase, numbers, and symbols."
                labelResolver={(score) =>
                  score >= 4
                    ? "Strong"
                    : score === 3
                      ? "Good"
                      : score === 2
                        ? "Fair"
                        : score === 1
                          ? "Weak"
                          : "Too weak"
                }
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={confirmFieldId} className="text-sm font-medium">
              Confirm new password
            </Label>
            <PasswordInput
              id={confirmFieldId}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              disabled={status === "pending"}
              aria-invalid={Boolean(confirmFieldError)}
              aria-describedby={
                confirmFieldError ? `${confirmFieldId}-error` : undefined
              }
              toggleTestId="change-password-confirm-reveal"
              iconClassName="w-4 h-4"
              toggleClassName="right-2"
              className={cn(
                "pr-10",
                confirmFieldError &&
                  "border-destructive focus-visible:border-destructive",
              )}
            />
            {confirmFieldError && (
              <p
                id={`${confirmFieldId}-error`}
                className="text-sm text-destructive"
                role="alert"
                data-testid="change-password-confirm-error"
              >
                {confirmFieldError}
              </p>
            )}
          </div>

          {bannerCopy && (
            <div
              className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 flex items-center justify-between gap-2"
              role="alert"
              data-testid="change-password-banner"
            >
              <p className="text-sm text-destructive">{bannerCopy}</p>
              {classificationKind === "retryable" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleRetry}
                  disabled={submitDisabled}
                  className="shrink-0 gap-1"
                  data-testid="change-password-retry"
                >
                  <RefreshCw className="w-3 h-3" />
                  Retry
                </Button>
              )}
            </div>
          )}

          {error &&
            !bannerCopy &&
            !currentFieldError &&
            !newFieldError &&
            !confirmFieldError && (
              <InlineError message="We could not change your password. Please try again." />
            )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-border">
            <a
              href="/forgot-password"
              className="text-sm text-default hover:underline"
              data-testid="change-password-forgot-link"
            >
              Forgot your password?
            </a>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={handleCancel}
                disabled={status === "pending"}
                data-testid="change-password-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitDisabled}
                data-testid="change-password-submit"
              >
                {status === "pending" && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                Change password
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export const ChangePasswordCard = memo(ChangePasswordCardInner);
