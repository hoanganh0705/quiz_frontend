"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import {
  AuditActionShell,
  type AuditActionBreadcrumb,
} from "@/features/admin/components/AuditActionShell";
import { RequestIdBanner } from "@/features/admin/components/RequestIdBanner";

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
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

import { COMMENT_REPORT_ACTIONS } from "../action-enum";
import { useHideComment, useRestoreComment } from "../hooks/useHideComment";

import type { ApiError } from "@/lib/api/core/ApiError";

const RESTORE_COMMENT_METADATA = {
  breadcrumbAction: "b.admin.comment_moderation.restore",
  requiresTypedConfirm: false,
  confirmString: null as string | null,
};

type OutcomeKind =
  | "forbidden"
  | "not-found"
  | "already-hidden"
  | "not-hidden"
  | "reverted"
  | "success"
  | null;

interface OutcomeNoticeProps {
  outcome: OutcomeKind;
  error: ApiError | null;
  commentId: string;
  variant: "hide" | "restore";
}

function hideCopyForOutcome(
  outcome: OutcomeKind,
): { title: string; description: string } | null {
  if (outcome === null || outcome === "success") return null;
  switch (outcome) {
    case "forbidden":
      return {
        title: "Permission denied",
        description:
          "Your account no longer has permission to hide this comment. No change was made.",
      };
    case "not-found":
      return {
        title: "Comment no longer exists",
        description:
          "The comment was deleted before the action could be applied. The queue has been refreshed.",
      };
    case "already-hidden":
      return {
        title: "Comment is already hidden",
        description: "No change was made.",
      };
    case "reverted":
      return {
        title: "Could not hide the comment",
        description:
          "The hide request failed. No change was made. Copy the request ID and retry.",
      };
    default:
      return null;
  }
}

function restoreCopyForOutcome(
  outcome: OutcomeKind,
): { title: string; description: string } | null {
  if (outcome === null || outcome === "success") return null;
  switch (outcome) {
    case "forbidden":
      return {
        title: "Permission denied",
        description:
          "Your account no longer has permission to restore this comment. No change was made.",
      };
    case "not-found":
      return {
        title: "Comment no longer exists",
        description:
          "The comment was deleted before the action could be applied. The queue has been refreshed.",
      };
    case "not-hidden":
      return {
        title: "Comment is not hidden",
        description: "No change was made.",
      };
    case "reverted":
      return {
        title: "Could not restore the comment",
        description:
          "The restore request failed. No change was made. Copy the request ID and retry.",
      };
    default:
      return null;
  }
}

function OutcomeNotice({
  outcome,
  error,
  commentId,
  variant,
}: OutcomeNoticeProps): React.ReactElement | null {
  const copy =
    variant === "hide"
      ? hideCopyForOutcome(outcome)
      : restoreCopyForOutcome(outcome);
  if (copy === null) return null;
  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/10 dark:bg-destructive/15 px-3.5 py-2.5 text-xs text-foreground"
      data-testid={
        variant === "hide"
          ? `comment-hide-confirm-outcome-${commentId}`
          : `comment-restore-confirm-outcome-${commentId}`
      }
    >
      <p className="font-semibold text-destructive">{copy.title}</p>
      <p className="mt-1 text-foreground/85 leading-relaxed">
        {copy.description}
      </p>
      <RequestIdBanner error={error} />
    </div>
  );
}

export interface HideCommentDialogProps {
  open: boolean;
  commentId: string | null;
  threadId?: string | null;
  onClose: () => void;
}

export function HideCommentDialog({
  open,
  commentId,
  threadId = null,
  onClose,
}: HideCommentDialogProps): React.ReactElement | null {
  const toast = useToast();
  const lastToastedErrorRef = useRef<unknown>(null);
  const { hide, isPending, error, lastOutcome } = useHideComment();
  const metadata = COMMENT_REPORT_ACTIONS.hide_comment;

  useEffect(() => {
    const failureErr = lastOutcome?.cause ?? error ?? null;
    if (!failureErr) {
      lastToastedErrorRef.current = null;
      return;
    }
    if (lastToastedErrorRef.current === failureErr) return;
    lastToastedErrorRef.current = failureErr;
    pushErrorToast(toast, failureErr, "Couldn't hide comment");
  }, [error, lastOutcome, toast]);

  const isActive = open && commentId !== null;

  const [typedInput, setTypedInput] = useState("");
  const matchesTypedConfirm =
    metadata === null || !metadata.requiresTypedConfirm
      ? true
      : metadata.confirmString !== null &&
        typedInput === metadata.confirmString;

  const beforeSnapshot = useMemo(() => {
    if (commentId === null) return null;
    return {
      commentId,
      threadId,
    };
  }, [commentId, threadId]);

  const mutate = useCallback(async () => {
    if (commentId === null) {
      throw new Error("Cannot hide without a comment id.");
    }
    const outcome = await hide(commentId);
    if (outcome.kind !== "success") {
      throw outcome.cause ?? new Error("Could not hide comment.");
    }
    return outcome;
  }, [commentId, hide]);

  const handleShellBreadcrumb = useCallback(
    (breadcrumb: AuditActionBreadcrumb) => {
      if (breadcrumb.status === "success") {
        toast.success(
          "Comment hidden",
          "The comment is no longer visible to players.",
        );
        setTypedInput("");
        onClose();
      }
    },
    [onClose, toast],
  );

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        setTypedInput("");
        onClose();
      }
    },
    [onClose],
  );

  if (!isActive || commentId === null) {
    return null;
  }

  const outcomeKind = lastOutcome?.kind ?? null;
  const hasFailure =
    outcomeKind === "forbidden" ||
    outcomeKind === "not-found" ||
    outcomeKind === "already-hidden" ||
    outcomeKind === "reverted";
  const confirmDisabled = isPending || !matchesTypedConfirm;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        data-testid={`comment-hide-confirm-dialog-${commentId}`}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Hide comment</AlertDialogTitle>
          <AlertDialogDescription>
            The comment will be removed from public view. You can restore it at
            any time from the moderation queue.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {metadata.requiresTypedConfirm && metadata.confirmString !== null ? (
          <div
            className="space-y-2"
            data-testid={`comment-hide-confirm-typed-${commentId}`}
          >
            <Label htmlFor={`comment-hide-typed-confirm-${commentId}`}>
              Type <span className="font-mono">{metadata.confirmString}</span>{" "}
              to confirm
            </Label>
            <Input
              id={`comment-hide-typed-confirm-${commentId}`}
              value={typedInput}
              onChange={(event) => setTypedInput(event.target.value)}
              placeholder={metadata.confirmString}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              data-testid={`comment-hide-confirm-typed-input-${commentId}`}
            />
          </div>
        ) : null}

        {hasFailure ? (
          <OutcomeNotice
            outcome={outcomeKind}
            error={error}
            commentId={commentId}
            variant="hide"
          />
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={isPending}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </AlertDialogCancel>
          <AuditActionShell
            action={metadata.breadcrumbAction}
            before={beforeSnapshot}
            redactFields={["commentBody", "threadBody"]}
            mutate={mutate}
            onBreadcrumb={handleShellBreadcrumb}
          >
            {(shell) => (
              <Button
                type="button"
                variant="destructive"
                disabled={confirmDisabled || shell.isPending}
                onClick={shell.retry}
                data-testid={`comment-hide-confirm-action-${commentId}`}
              >
                {isPending || shell.isPending ? "Working…" : "Hide comment"}
              </Button>
            )}
          </AuditActionShell>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export interface RestoreCommentDialogProps {
  open: boolean;
  commentId: string | null;
  threadId?: string | null;
  onClose: () => void;
}

export function RestoreCommentDialog({
  open,
  commentId,
  threadId = null,
  onClose,
}: RestoreCommentDialogProps): React.ReactElement | null {
  const toast = useToast();
  const lastToastedErrorRef = useRef<unknown>(null);
  const { restore, isPending, error, lastOutcome } = useRestoreComment();
  const metadata = RESTORE_COMMENT_METADATA;

  useEffect(() => {
    const failureErr = lastOutcome?.cause ?? error ?? null;
    if (!failureErr) {
      lastToastedErrorRef.current = null;
      return;
    }
    if (lastToastedErrorRef.current === failureErr) return;
    lastToastedErrorRef.current = failureErr;
    pushErrorToast(toast, failureErr, "Couldn't restore comment");
  }, [error, lastOutcome, toast]);

  const isActive = open && commentId !== null;

  const [typedInput, setTypedInput] = useState("");
  const matchesTypedConfirm =
    !metadata.requiresTypedConfirm
      ? true
      : metadata.confirmString !== null &&
        typedInput === metadata.confirmString;

  const beforeSnapshot = useMemo(() => {
    if (commentId === null) return null;
    return {
      commentId,
      threadId,
    };
  }, [commentId, threadId]);

  const mutate = useCallback(async () => {
    if (commentId === null) {
      throw new Error("Cannot restore without a comment id.");
    }
    const outcome = await restore(commentId);
    if (outcome.kind !== "success") {
      throw outcome.cause ?? new Error("Could not restore comment.");
    }
    return outcome;
  }, [commentId, restore]);

  const handleShellBreadcrumb = useCallback(
    (breadcrumb: AuditActionBreadcrumb) => {
      if (breadcrumb.status === "success") {
        toast.success(
          "Comment restored",
          "The comment is visible to players again.",
        );
        setTypedInput("");
        onClose();
      }
    },
    [onClose, toast],
  );

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        setTypedInput("");
        onClose();
      }
    },
    [onClose],
  );

  if (!isActive || commentId === null) {
    return null;
  }

  const outcomeKind = lastOutcome?.kind ?? null;
  const hasFailure =
    outcomeKind === "forbidden" ||
    outcomeKind === "not-found" ||
    outcomeKind === "not-hidden" ||
    outcomeKind === "reverted";
  const confirmDisabled = isPending || !matchesTypedConfirm;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        data-testid={`comment-restore-confirm-dialog-${commentId}`}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Restore comment</AlertDialogTitle>
          <AlertDialogDescription>
            The comment will be visible to the public again.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {metadata.requiresTypedConfirm && metadata.confirmString !== null ? (
          <div
            className="space-y-2"
            data-testid={`comment-restore-confirm-typed-${commentId}`}
          >
            <Label htmlFor={`comment-restore-typed-confirm-${commentId}`}>
              Type <span className="font-mono">{metadata.confirmString}</span>{" "}
              to confirm
            </Label>
            <Input
              id={`comment-restore-typed-confirm-${commentId}`}
              value={typedInput}
              onChange={(event) => setTypedInput(event.target.value)}
              placeholder={metadata.confirmString}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              data-testid={`comment-restore-confirm-typed-input-${commentId}`}
            />
          </div>
        ) : null}

        {hasFailure ? (
          <OutcomeNotice
            outcome={outcomeKind}
            error={error}
            commentId={commentId}
            variant="restore"
          />
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={isPending}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </AlertDialogCancel>
          <AuditActionShell
            action={metadata.breadcrumbAction}
            before={beforeSnapshot}
            redactFields={["commentBody", "threadBody"]}
            mutate={mutate}
            onBreadcrumb={handleShellBreadcrumb}
          >
            {(shell) => (
              <Button
                type="button"
                disabled={confirmDisabled || shell.isPending}
                onClick={shell.retry}
                data-testid={`comment-restore-confirm-action-${commentId}`}
              >
                {isPending || shell.isPending ? "Working…" : "Restore comment"}
              </Button>
            )}
          </AuditActionShell>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
