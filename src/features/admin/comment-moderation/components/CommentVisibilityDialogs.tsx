"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { AuditActionShell } from "@/features/admin/components/AuditActionShell";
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

import type { AuditActionBreadcrumb } from "@/features/admin/components/AuditActionShell";
import type { ApiError } from "@/lib/api/core/ApiError";

type VisibilityAction = "hide" | "restore";

type OutcomeKind =
  | "forbidden"
  | "not-found"
  | "already-hidden"
  | "not-hidden"
  | "reverted"
  | "success"
  | null;

interface VisibilityActionConfig {
  breadcrumbAction: string;
  requiresTypedConfirm: boolean;
  confirmString: string | null;
  title: string;
  description: string;
  buttonLabel: string;
  buttonVariant?: "destructive";
  errorToastTitle: string;
  successToastTitle: string;
  successToastBody: string;
}

const ACTION_CONFIG: Record<VisibilityAction, VisibilityActionConfig> = {
  hide: {
    breadcrumbAction: COMMENT_REPORT_ACTIONS.hide_comment.breadcrumbAction,
    requiresTypedConfirm:
      COMMENT_REPORT_ACTIONS.hide_comment.requiresTypedConfirm,
    confirmString: COMMENT_REPORT_ACTIONS.hide_comment.confirmString,
    title: "Hide comment",
    description:
      "The comment will be removed from public view. You can restore it at any time from the moderation queue.",
    buttonLabel: "Hide comment",
    buttonVariant: "destructive",
    errorToastTitle: "Couldn't hide comment",
    successToastTitle: "Comment hidden",
    successToastBody: "The comment is no longer visible to players.",
  },
  restore: {
    breadcrumbAction: "b.admin.comment_moderation.restore",
    requiresTypedConfirm: false,
    confirmString: null,
    title: "Restore comment",
    description: "The comment will be visible to the public again.",
    buttonLabel: "Restore comment",
    errorToastTitle: "Couldn't restore comment",
    successToastTitle: "Comment restored",
    successToastBody: "The comment is visible to players again.",
  },
};

function copyForOutcome(
  action: VisibilityAction,
  outcome: OutcomeKind,
): { title: string; description: string } | null {
  switch (outcome) {
    case "forbidden":
      return {
        title: "Permission denied",
        description: `Your account no longer has permission to ${action} this comment. No change was made.`,
      };
    case "not-found":
      return {
        title: "Comment no longer exists",
        description:
          "The comment was deleted before the action could be applied. The queue has been refreshed.",
      };
    case "already-hidden":
      return action === "hide"
        ? {
            title: "Comment is already hidden",
            description: "No change was made.",
          }
        : null;
    case "not-hidden":
      return action === "restore"
        ? {
            title: "Comment is not hidden",
            description: "No change was made.",
          }
        : null;
    case "reverted":
      return {
        title: `Could not ${action} the comment`,
        description: `The ${action} request failed. No change was made. Copy the request ID and retry.`,
      };
    default:
      return null;
  }
}

interface CommentVisibilityDialogBaseProps {
  open: boolean;
  commentId: string | null;
  threadId?: string | null;
  onClose: () => void;
}

interface SharedVisibilityDialogProps extends CommentVisibilityDialogBaseProps {
  action: VisibilityAction;
  execute: (commentId: string) => Promise<unknown>;
  isPending: boolean;
  error: ApiError | null;
  lastOutcome: { kind: OutcomeKind; cause?: unknown } | null;
}

function CommentVisibilityDialog({
  action,
  open,
  commentId,
  threadId = null,
  onClose,
  execute,
  isPending,
  error,
  lastOutcome,
}: SharedVisibilityDialogProps): React.ReactElement | null {
  const toast = useToast();
  const lastToastedErrorRef = useRef<unknown>(null);
  const config = ACTION_CONFIG[action];

  useEffect(() => {
    const failureErr = lastOutcome?.cause ?? error ?? null;
    if (!failureErr) {
      lastToastedErrorRef.current = null;
      return;
    }
    if (lastToastedErrorRef.current === failureErr) return;
    lastToastedErrorRef.current = failureErr;
    pushErrorToast(toast, failureErr, config.errorToastTitle);
  }, [config.errorToastTitle, error, lastOutcome, toast]);

  const [typedInput, setTypedInput] = useState("");
  const matchesTypedConfirm = !config.requiresTypedConfirm
    ? true
    : config.confirmString !== null && typedInput === config.confirmString;

  const beforeSnapshot = useMemo(
    () => (commentId === null ? null : { commentId, threadId }),
    [commentId, threadId],
  );

  const mutate = useCallback(async () => {
    if (commentId === null) {
      throw new Error(`Cannot ${action} without a comment id.`);
    }
    return await execute(commentId);
  }, [action, commentId, execute]);

  const handleShellBreadcrumb = useCallback(
    (breadcrumb: AuditActionBreadcrumb) => {
      if (breadcrumb.status === "success") {
        toast.success(config.successToastTitle, config.successToastBody);
        setTypedInput("");
        onClose();
      }
    },
    [config.successToastBody, config.successToastTitle, onClose, toast],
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

  if (!open || commentId === null) {
    return null;
  }

  const outcomeCopy = copyForOutcome(action, lastOutcome?.kind ?? null);
  const confirmDisabled = isPending || !matchesTypedConfirm;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        data-testid={`comment-${action}-confirm-dialog-${commentId}`}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{config.title}</AlertDialogTitle>
          <AlertDialogDescription>{config.description}</AlertDialogDescription>
        </AlertDialogHeader>

        {config.requiresTypedConfirm && config.confirmString !== null ? (
          <div
            className="space-y-2"
            data-testid={`comment-${action}-confirm-typed-${commentId}`}
          >
            <Label htmlFor={`comment-${action}-typed-confirm-${commentId}`}>
              Type <span className="font-mono">{config.confirmString}</span> to
              confirm
            </Label>
            <Input
              id={`comment-${action}-typed-confirm-${commentId}`}
              value={typedInput}
              onChange={(event) => setTypedInput(event.target.value)}
              placeholder={config.confirmString}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              data-testid={`comment-${action}-confirm-typed-input-${commentId}`}
            />
          </div>
        ) : null}

        {outcomeCopy !== null ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 dark:bg-destructive/15 px-3.5 py-2.5 text-xs text-foreground"
            data-testid={`comment-${action}-confirm-outcome-${commentId}`}
          >
            <p className="font-semibold text-destructive">
              {outcomeCopy.title}
            </p>
            <p className="mt-1 text-foreground/85 leading-relaxed">
              {outcomeCopy.description}
            </p>
            <RequestIdBanner error={error} />
          </div>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={isPending}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </AlertDialogCancel>
          <AuditActionShell
            action={config.breadcrumbAction}
            before={beforeSnapshot}
            redactFields={["commentBody", "threadBody"]}
            mutate={mutate}
            onBreadcrumb={handleShellBreadcrumb}
          >
            {(shell) => (
              <Button
                type="button"
                variant={config.buttonVariant}
                disabled={confirmDisabled || shell.isPending}
                onClick={shell.retry}
                data-testid={`comment-${action}-confirm-action-${commentId}`}
              >
                {isPending || shell.isPending ? "Working…" : config.buttonLabel}
              </Button>
            )}
          </AuditActionShell>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export type HideCommentDialogProps = CommentVisibilityDialogBaseProps;

export function HideCommentDialog(
  props: HideCommentDialogProps,
): React.ReactElement | null {
  const { hide, isPending, error, lastOutcome } = useHideComment();
  return (
    <CommentVisibilityDialog
      {...props}
      action="hide"
      execute={hide}
      isPending={isPending}
      error={error}
      lastOutcome={lastOutcome}
    />
  );
}

export type RestoreCommentDialogProps = CommentVisibilityDialogBaseProps;

export function RestoreCommentDialog(
  props: RestoreCommentDialogProps,
): React.ReactElement | null {
  const { restore, isPending, error, lastOutcome } = useRestoreComment();
  return (
    <CommentVisibilityDialog
      {...props}
      action="restore"
      execute={restore}
      isPending={isPending}
      error={error}
      lastOutcome={lastOutcome}
    />
  );
}
