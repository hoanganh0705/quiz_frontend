"use client";

import { RefreshCw } from "lucide-react";

import {
  isDeletionConflict,
  isDeletionUncertain,
  isDeletionValidation,
} from "@/features/auth/errors/auth-errors";

import { Button } from "@/components/ui/Button";

import type { DeletionErrorClassification } from "@/features/auth/errors/auth-errors";

export function DeleteAccountBannerError({
  classification,
  onRecheck,
}: {
  classification: DeletionErrorClassification;
  onRecheck: () => void | Promise<void>;
}): React.JSX.Element {
  if (isDeletionConflict(classification)) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/20"
      >
        <p className="text-sm text-amber-800 dark:text-amber-200">
          We could not delete your account right now. We need to check your
          account state before you try again.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void onRecheck()}
          className="mt-2"
        >
          <RefreshCw className="mr-1 h-3 w-3" aria-hidden="true" />
          Re-check account state
        </Button>
      </div>
    );
  }

  if (isDeletionUncertain(classification)) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/20"
      >
        <p className="text-sm text-amber-800 dark:text-amber-200">
          We could not confirm whether your account was deleted. Please re-check
          before trying again.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void onRecheck()}
          className="mt-2"
        >
          <RefreshCw className="mr-1 h-3 w-3" aria-hidden="true" />
          Re-check account state
        </Button>
      </div>
    );
  }

  if (classification.kind === "auth_terminal") {
    return (
      <div
        role="alert"
        className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/20"
      >
        <p className="text-sm text-amber-800 dark:text-amber-200">
          Your session has expired. Please sign in again.
        </p>
      </div>
    );
  }

  if (classification.kind === "not_found") {
    return (
      <div
        role="alert"
        className="rounded-lg border border-border bg-muted p-3"
      >
        <p className="text-sm text-muted-foreground">
          Your account is no longer available. You are being signed out.
        </p>
      </div>
    );
  }

  if (isDeletionValidation(classification)) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/20"
      >
        <p className="text-sm text-amber-800 dark:text-amber-200">
          Please correct the highlighted fields and try again.
        </p>
      </div>
    );
  }

  return (
    <div role="alert" className="rounded-lg border border-border bg-muted p-3">
      <p className="text-sm text-muted-foreground">
        We could not confirm whether your account was deleted. Please re-check
        before trying again.
      </p>
    </div>
  );
}
