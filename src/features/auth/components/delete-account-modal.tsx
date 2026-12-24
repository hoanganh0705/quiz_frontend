"use client";

import { useCallback, useEffect, useState } from "react";

import { AlertTriangle, Loader2 } from "lucide-react";

import { isInvalidCurrentPasswordDeletion } from "@/features/auth/errors/auth-errors";
import { DELETION_INTENT_TOKEN } from "@/features/auth/hooks/use-delete-account";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

import { DeleteAccountBannerError } from "./delete-account-banner-error";
import { PasswordInput } from "./password-input";

import type { FormEvent } from "react";
import type { UseDeleteAccountResult } from "@/features/auth/hooks/use-delete-account";

export interface DeleteAccountModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hook: UseDeleteAccountResult;
}

export function DeleteAccountModal({
  open,
  onOpenChange,
  hook,
}: DeleteAccountModalProps): React.JSX.Element {
  const [password, setPassword] = useState("");
  const [typedConfirmation, setTypedConfirmation] = useState("");

  useEffect(() => {
    return () => {
      setPassword("");
      setTypedConfirmation("");
    };
  }, []);

  const state = hook.state;

  const isPending = state.kind === "pending";
  const isCleanup = state.kind === "cleanup";
  const isCompleted = state.kind === "completed";
  const isTerminal = isCleanup || isCompleted;

  const error =
    state.kind === "idle" || state.kind === "pending"
      ? state.error
      : state.kind === "uncertain"
        ? state.error
        : null;

  const classification = error?.classification ?? null;

  const passwordFieldError = Boolean(
    classification && isInvalidCurrentPasswordDeletion(classification),
  );

  const bannerError =
    classification && !isInvalidCurrentPasswordDeletion(classification)
      ? classification
      : null;

  const canSubmit =
    state.kind === "idle" &&
    password.length > 0 &&
    typedConfirmation === DELETION_INTENT_TOKEN &&
    !isTerminal;

  const passwordDisabled = isPending || isCleanup || isCompleted;

  const handleCloseAttempt = useCallback(
    (next: boolean) => {
      if (!next && (isPending || isTerminal)) {
        return;
      }
      if (!next) {
        hook.reset({ setPassword, setTypedConfirmation });
      }
      onOpenChange(next);
    },
    [hook, isPending, isTerminal, onOpenChange],
  );

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      if (!canSubmit) return;
      await hook.submit(password, typedConfirmation);
    },
    [canSubmit, hook, password, typedConfirmation],
  );

  const handleRecheck = useCallback(async (): Promise<void> => {
    await hook.revalidate();
  }, [hook]);

  const handleCancel = useCallback((): void => {
    handleCloseAttempt(false);
  }, [handleCloseAttempt]);

  return (
    <Dialog open={open} onOpenChange={handleCloseAttempt}>
      <DialogContent
        className="sm:max-w-md"
        showCloseButton={!isTerminal && !isPending}
        onEscapeKeyDown={(e) => {
          if (isTerminal || isPending) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (isTerminal || isPending) e.preventDefault();
        }}
        onInteractOutside={(e) => {
          if (isTerminal || isPending) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            Delete your account?
          </DialogTitle>
          <DialogDescription>
            This permanently deletes your account, profile, and saved data.
            Other devices signed in to this account will be signed out
            immediately. This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {isCleanup || isCompleted ? (
          <div className="space-y-3 py-6" role="status" aria-live="polite">
            <div className="flex items-center gap-3">
              <Loader2
                className="h-5 w-5 animate-spin text-foreground"
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold">
                Your account is being deleted
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              We are clearing your local data and signing you out of every
              device. You will be redirected to the public homepage shortly.
            </p>
            {isCompleted ? (
              <p className="text-sm text-muted-foreground">
                Your account has been deleted. Sign up again any time.
              </p>
            ) : null}
          </div>
        ) : (
          <form
            id="delete-account-form"
            onSubmit={handleSubmit}
            className="space-y-4 py-4"
          >
            <div
              className="rounded-lg border border-destructive/20 bg-destructive/10 p-3"
              role="note"
            >
              <p className="text-sm font-medium text-destructive">
                What gets deleted
              </p>
              <p className="mt-2 text-sm text-destructive/80">
                Your profile, your quizzes, your bookmarks, your activity
                history, and every active session will be removed. The
                refresh-token cookie will be cleared.
              </p>
            </div>

            {bannerError ? (
              <DeleteAccountBannerError
                classification={bannerError}
                onRecheck={handleRecheck}
              />
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="delete-account-password">Current password</Label>
              <PasswordInput
                id="delete-account-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your current password"
                autoComplete="current-password"
                disabled={passwordDisabled}
                aria-invalid={passwordFieldError}
                aria-describedby={
                  passwordFieldError
                    ? "delete-account-password-error"
                    : undefined
                }
                iconClassName="h-4 w-4"
                className="pr-10"
              />
              {passwordFieldError ? (
                <p
                  id="delete-account-password-error"
                  className="text-sm text-destructive"
                  role="alert"
                >
                  Current password is incorrect
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="delete-account-typed">
                Type DELETE to confirm
              </Label>
              <Input
                id="delete-account-typed"
                value={typedConfirmation}
                onChange={(e) => setTypedConfirmation(e.target.value)}
                placeholder="DELETE"
                disabled={passwordDisabled}
                aria-describedby="delete-account-typed-hint"
                className="font-mono"
              />
              <p
                id="delete-account-typed-hint"
                className="text-xs text-muted-foreground"
              >
                Enter the word DELETE in capital letters to confirm.
              </p>
            </div>
          </form>
        )}

        {!isCleanup && !isCompleted ? (
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="delete-account-form"
              variant="destructive"
              disabled={!canSubmit}
              aria-busy={isPending}
              aria-label="Permanently delete my account"
            >
              {isPending ? (
                <>
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Deleting your account…
                </>
              ) : (
                "Permanently delete my account"
              )}
            </Button>
          </DialogFooter>
        ) : isCleanup ? (
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled
              aria-busy={true}
              aria-label="Signing you out everywhere…"
            >
              <Loader2
                className="mr-2 h-4 w-4 animate-spin"
                aria-hidden="true"
              />
              Signing you out everywhere…
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
