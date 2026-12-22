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

import {
  COMMENT_REPORT_ACTIONS,
  type CommentReportConsumerAction,
} from "../action-enum";
import { useResolveCommentReport } from "../hooks/useResolveCommentReport";

import type { ApiError } from "@/lib/api/core/ApiError";
import type { CommentReportDto } from "../admin-comment-report-types";

export interface CommentReportActionConfirmDialogProps {
  open: boolean;
  report: CommentReportDto | null;
  action: CommentReportConsumerAction | null;
  onClose: () => void;
}

interface OutcomeNoticeProps {
  outcome:
    | "forbidden"
    | "not-found"
    | "already-resolved"
    | "reverted"
    | "success"
    | null;
  error: ApiError | null;
  reportId: string;
}

function formatReason(reason: string): string {
  if (!reason) return "Reported comment";
  return reason
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function OutcomeNotice({
  outcome,
  error,
  reportId,
}: OutcomeNoticeProps): React.ReactElement | null {
  if (outcome === null || outcome === "success") return null;

  let title: string;
  let description: string;
  if (outcome === "forbidden") {
    title = "Permission denied";
    description =
      "Your account no longer has permission to perform this action. The status was not changed.";
  } else if (outcome === "not-found") {
    title = "Report no longer exists";
    description =
      "Another moderator already resolved this report, or the comment was deleted. The queue has been refreshed.";
  } else if (outcome === "already-resolved") {
    title = "Report already handled";
    description =
      "Another moderator already resolved this report. The queue has been refreshed.";
  } else {
    title = "Could not save the action";
    description =
      "The moderation request failed. The status was not changed. Copy the request ID and retry.";
  }

  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/10 dark:bg-destructive/15 px-3.5 py-2.5 text-xs text-foreground"
      data-testid={`comment-report-confirm-outcome-${reportId}`}
    >
      <p className="font-semibold text-destructive">{title}</p>
      <p className="mt-1 text-foreground/85 leading-relaxed">{description}</p>
      <RequestIdBanner error={error} />
    </div>
  );
}

export function CommentReportActionConfirmDialog({
  open,
  report,
  action,
  onClose,
}: CommentReportActionConfirmDialogProps): React.ReactElement | null {
  const toast = useToast();
  const lastToastedErrorRef = useRef<unknown>(null);
  const { resolve, isPending, error, lastOutcome } = useResolveCommentReport();

  useEffect(() => {
    const failureErr = lastOutcome?.cause ?? error ?? null;
    if (!failureErr) {
      lastToastedErrorRef.current = null;
      return;
    }
    if (lastToastedErrorRef.current === failureErr) return;
    lastToastedErrorRef.current = failureErr;
    pushErrorToast(toast, failureErr, "Couldn't resolve comment report");
  }, [error, lastOutcome, toast]);

  const isActive = open && report !== null && action !== null;
  const metadata = action !== null ? COMMENT_REPORT_ACTIONS[action] : null;

  const [typedInput, setTypedInput] = useState("");
  const matchesTypedConfirm =
    metadata === null || !metadata.requiresTypedConfirm
      ? true
      : metadata.confirmString !== null &&
        typedInput === metadata.confirmString;

  const beforeSnapshot = useMemo(() => {
    if (report === null) return null;
    return {
      reportId: report.reportId,
      commentId: report.commentId,
      reason: report.reason,
      status: report.status,
    };
  }, [report]);

  const mutate = useCallback(async () => {
    if (report === null || action === null) {
      throw new Error("Cannot resolve without a report and an action.");
    }
    const outcome = await resolve(report.reportId, action);
    if (outcome.kind !== "success") {
      throw outcome.cause ?? new Error("Moderation action did not succeed.");
    }
    return outcome;
  }, [report, action, resolve]);

  const handleShellBreadcrumb = useCallback(
    (breadcrumb: AuditActionBreadcrumb) => {
      if (breadcrumb.status === "success") {
        toast.success(
          "Report resolved",
          "The comment moderation action has been applied.",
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

  if (!isActive || report === null || action === null || metadata === null) {
    return null;
  }

  const outcomeKind = (lastOutcome?.kind ?? null) as
    | "forbidden"
    | "not-found"
    | "already-resolved"
    | "reverted"
    | "success"
    | null;
  const outcomeError = lastOutcome?.cause ?? error ?? null;

  const hasFailure =
    outcomeKind === "forbidden" ||
    outcomeKind === "not-found" ||
    outcomeKind === "already-resolved" ||
    outcomeKind === "reverted";
  const confirmDisabled = isPending || !matchesTypedConfirm;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        data-testid={`comment-report-confirm-dialog-${report.reportId}`}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{metadata.label}</AlertDialogTitle>
          <AlertDialogDescription>
            {metadata.requiresCompanionHide
              ? "This will hide the reported comment from public view and mark the report as resolved. You can restore the comment later."
              : `This will update the report status to "${metadata.sdkStatus}".`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div
          className="rounded-lg border border-border bg-muted/35 px-3.5 py-2.5 text-xs text-foreground space-y-1"
          data-testid={`comment-report-confirm-summary-${report.reportId}`}
        >
          <p className="font-semibold text-foreground">Reported comment</p>
          <p className="text-muted-foreground">
            Reason:{" "}
            <span className="font-medium text-foreground">
              {formatReason(report.reason)}
            </span>
          </p>
          {report.details ? (
            <p className="text-muted-foreground line-clamp-2">
              &ldquo;{report.details}&rdquo;
            </p>
          ) : null}
        </div>

        {metadata.requiresTypedConfirm && metadata.confirmString !== null ? (
          <div
            className="space-y-2"
            data-testid={`comment-report-confirm-typed-${report.reportId}`}
          >
            <Label htmlFor={`typed-confirm-${report.reportId}`}>
              Type <span className="font-mono">{metadata.confirmString}</span>{" "}
              to confirm
            </Label>
            <Input
              id={`typed-confirm-${report.reportId}`}
              value={typedInput}
              onChange={(event) => setTypedInput(event.target.value)}
              placeholder={metadata.confirmString}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              data-testid={`comment-report-confirm-typed-input-${report.reportId}`}
            />
          </div>
        ) : null}

        {hasFailure && outcomeError !== null ? (
          <OutcomeNotice
            outcome={outcomeKind}
            error={outcomeError}
            reportId={report.reportId}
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
            redactFields={["reporterId", "details"]}
            mutate={mutate}
            onBreadcrumb={handleShellBreadcrumb}
          >
            {(shell) => (
              <Button
                type="button"
                variant={
                  metadata.auditActionType === "destructive"
                    ? "destructive"
                    : "default"
                }
                disabled={confirmDisabled || shell.isPending}
                onClick={shell.retry}
                data-testid={`comment-report-confirm-action-${report.reportId}`}
              >
                {isPending || shell.isPending ? "Working…" : metadata.label}
              </Button>
            )}
          </AuditActionShell>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
