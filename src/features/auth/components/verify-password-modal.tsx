"use client";

import { useCallback, useEffect, useId, useState } from "react";

import { Loader2, RefreshCw } from "lucide-react";

import { useVerifyPassword } from "@/features/auth/hooks/use-verify-password";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/AlertDialog";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { InlineError } from "@/components/ui/loading-states/ErrorState";

import { cn } from "@/shared/utils/merge-class-names";

import { PasswordInput } from "./password-input";

export interface VerifyPasswordModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: () => void;
  hookDeps?: Parameters<typeof useVerifyPassword>[0];
}

export function VerifyPasswordModal({
  open,
  onClose,
  onVerified,
  hookDeps,
}: VerifyPasswordModalProps) {
  const passwordFieldId = useId();
  const { verify, status, error, result, reset } = useVerifyPassword(hookDeps);
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (open) {
      reset();
      setPassword("");
    }
  }, [open, reset]);

  useEffect(() => {
    if (status === "success" && result?.valid === true) {
      onVerified();
    }
  }, [status, result, onVerified]);

  useEffect(() => {
    if (error?.classification.kind === "auth_terminal") {
      onClose();
    }
  }, [error, onClose]);

  useEffect(() => {
    if (error?.classification.kind === "invalid_current") {
      setPassword("");
    }
  }, [error]);

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>): void => {
      e.preventDefault();
      if (!password || status === "pending") return;
      void verify(password);
    },
    [password, status, verify],
  );

  const handleCancel = useCallback((): void => {
    reset();
    setPassword("");
    onClose();
  }, [onClose, reset]);

  const classification = error?.classification.kind;

  const fieldErrorCopy =
    classification === "invalid_current"
      ? "Current password is incorrect"
      : null;

  const bannerCopy =
    classification === "retryable"
      ? "We could not confirm your password. Please try again."
      : classification === "auth_terminal"
        ? "Your session has expired. Please sign in again."
        : classification === "conflict"
          ? "This account cannot change its password here. Use the recovery link below to set one up."
          : null;

  const submitDisabled = !password || status === "pending";

  const onOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        handleCancel();
      }
    },
    [handleCancel],
  );

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className="sm:max-w-md"
        data-testid="verify-password-modal"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm your password</AlertDialogTitle>
          <AlertDialogDescription>
            Enter your current password to continue. This step proves it is you
            before we make a change to your account.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor={passwordFieldId} className="text-sm font-medium">
              Current password
            </Label>
            <PasswordInput
              id={passwordFieldId}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your current password"
              disabled={status === "pending"}
              aria-invalid={classification === "invalid_current"}
              aria-describedby={
                fieldErrorCopy ? `${passwordFieldId}-error` : undefined
              }
              toggleTestId="verify-password-reveal"
              iconClassName="w-4 h-4"
              toggleClassName="right-2"
              className={cn(
                "pr-10",
                classification === "invalid_current" &&
                  "border-destructive focus-visible:border-destructive",
              )}
            />
            {fieldErrorCopy && (
              <p
                id={`${passwordFieldId}-error`}
                className="text-sm text-destructive"
                role="alert"
                data-testid="verify-password-field-error"
              >
                {fieldErrorCopy}
              </p>
            )}
          </div>

          {bannerCopy && (
            <div
              className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 flex items-center justify-between gap-2"
              role="alert"
              data-testid="verify-password-banner"
            >
              <p className="text-sm text-destructive">{bannerCopy}</p>
              {classification === "retryable" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => password && void verify(password)}
                  disabled={!password || status === "pending"}
                  className="shrink-0 gap-1"
                  data-testid="verify-password-retry"
                >
                  <RefreshCw className="w-3 h-3" />
                  Retry
                </Button>
              )}
            </div>
          )}

          {error && !bannerCopy && !fieldErrorCopy && (
            <InlineError message="We could not confirm your password. Please try again." />
          )}

          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel
              type="button"
              onClick={handleCancel}
              disabled={status === "pending"}
              data-testid="verify-password-cancel"
            >
              Cancel
            </AlertDialogCancel>
            <Button
              type="submit"
              disabled={submitDisabled}
              data-testid="verify-password-submit"
            >
              {status === "pending" && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              Continue
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
