"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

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

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { AuditActionShell } from "@/features/admin/components/AuditActionShell";
import { RequestIdBanner } from "@/features/admin/components/RequestIdBanner";

import { useResolveReviewReport } from "@/features/admin/review-moderation/hooks/useResolveReviewReport";
import {
  REPORT_ACTIONS,
  type ReportConsumerAction,
} from "@/features/admin/review-moderation/action-enum";
import type { AdminReportDto } from "@/features/admin/review-moderation/admin-report-types";

export interface ReviewReportActionConfirmDialogProps {
  open: boolean;

  report: AdminReportDto | null;

  action: ReportConsumerAction | null;

  onClose: () => void;
}

export function ReviewReportActionConfirmDialog({
  open,
  report,
  action,
  onClose,
}: ReviewReportActionConfirmDialogProps): React.ReactElement | null {
  const toast = useToast();
  const lastToastedErrorRef = useRef<unknown>(null);
  const { resolve, isPending, error, lastOutcome } = useResolveReviewReport();

  useEffect(() => {
    const failureErr = lastOutcome?.cause ?? error ?? null;
    if (!failureErr) {
      lastToastedErrorRef.current = null;
      return;
    }
    if (lastToastedErrorRef.current === failureErr) return;
    lastToastedErrorRef.current = failureErr;
    pushErrorToast(toast, failureErr, "Couldn't resolve review report");
  }, [error, lastOutcome, toast]);

  const isActive = open && report !== null && action !== null;

  const metadata = action !== null ? REPORT_ACTIONS[action] : null;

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
      reviewId: report.reviewId,
      reportedUserId: report.reportedUserId,
      reason: report.reason,
      status: report.status,
      rating: report.rating,
    };
  }, [report]);

  const mutate = useCallback(async () => {
    if (report === null || action === null) {
      throw new Error("Cannot resolve without a report and an action.");
    }
    return resolve(report.reportId, action);
  }, [report, action, resolve]);

  const handleShellComplete = useCallback(
    (result: unknown) => {
      if (result !== undefined && result !== null) {
        toast.success(
          "Report resolved",
          "The review report action has been applied.",
        );
        onClose();
      }
    },
    [onClose, toast],
  );

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) onClose();
    },
    [onClose],
  );

  if (!isActive || report === null || action === null || metadata === null) {
    return null;
  }

  const outcomeKind = lastOutcome?.kind ?? null;
  const outcomeError = lastOutcome?.cause ?? error ?? null;

  const isForbidden = outcomeKind === "forbidden";
  const isNotFound = outcomeKind === "not-found";
  const isReverted = outcomeKind === "reverted";
  const hasFailure = isForbidden || isNotFound || isReverted;
  const confirmDisabled = isPending || !matchesTypedConfirm;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        data-testid={`review-report-confirm-dialog-${report.reportId}`}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{metadata.label}</AlertDialogTitle>
          <AlertDialogDescription>
            {metadata.irreversible
              ? "This is a destructive action and cannot be undone."
              : `This will change the report's status to ${metadata.sdkStatus}.`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div
          className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-foreground"
          data-testid={`review-report-confirm-summary-${report.reportId}`}
        >
          <p className="font-semibold">Offending review</p>
          <p className="mt-1">
            <span className="font-medium">{report.quizTitle}</span> — rated{" "}
            {report.rating}/5 by{" "}
            <span className="font-medium">{report.reviewerUsername}</span>.
          </p>
          {report.comment !== null && report.comment !== undefined ? (
            <p className="mt-1 italic">&ldquo;{report.comment}&rdquo;</p>
          ) : null}
          <p className="mt-2 text-muted-foreground">
            Reason: <span className="font-medium text-foreground capitalize">{report.reason.replace(/_/g, " ")}</span>
          </p>
        </div>

        {metadata.requiresTypedConfirm && metadata.confirmString !== null ? (
          <div
            className="space-y-2"
            data-testid={`review-report-confirm-typed-${report.reportId}`}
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
              data-testid={`review-report-confirm-typed-input-${report.reportId}`}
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
          <AlertDialogCancel disabled={isPending} onClick={onClose}>
            Cancel
          </AlertDialogCancel>
          <AuditActionShell
            action={metadata.breadcrumbAction}
            before={beforeSnapshot}
            redactFields={["reporterId", "details"]}
            mutate={mutate}
            onBreadcrumb={handleShellComplete}
          >
            {(shell) => (
              <Button
                type="button"
                variant={metadata.irreversible ? "destructive" : "default"}
                disabled={confirmDisabled || shell.isPending}
                onClick={async () => {
                  try {
                    const res = await mutate();
                    if (res !== undefined && res !== null) {
                      toast.success(
                        "Report resolved",
                        "The review report action has been applied.",
                      );
                    }
                  } catch (err) {
                    pushErrorToast(
                      toast,
                      err,
                      "Couldn't resolve review report",
                    );
                  }
                }}
                data-testid={`review-report-confirm-action-${report.reportId}`}
                className="gap-2"
              >
                {isPending || shell.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Working…</span>
                  </>
                ) : (
                  metadata.label
                )}
              </Button>
            )}
          </AuditActionShell>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface OutcomeNoticeProps {
  outcome: "forbidden" | "not-found" | "reverted" | "success" | null;
  error: import("@/lib/api/core/ApiError").ApiError | null;
  reportId: string;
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
      "Another admin already resolved this report, or the review was deleted. The queue has been refreshed.";
  } else {
    title = "Could not save the action";
    description =
      "The resolve request failed. The status was not changed. Copy the request id and retry.";
  }

  return (
    <div
      role="alert"
      className="rounded-md border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs text-destructive dark:bg-destructive/20"
      data-testid={`review-report-confirm-outcome-${reportId}`}
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-1">{description}</p>
      <RequestIdBanner error={error} />
    </div>
  );
}
