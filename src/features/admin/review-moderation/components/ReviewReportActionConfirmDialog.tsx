"use client";

import { useCallback, useMemo } from "react";

import {
  ModerationActionConfirmDialog,
  type ModerationActionOutcome,
} from "@/features/admin/components/ModerationShared";
import {
  REPORT_ACTIONS,
  type ReportConsumerAction,
} from "@/features/admin/review-moderation/action-enum";
import { useResolveReviewReport } from "@/features/admin/review-moderation/hooks/useResolveReviewReport";
import { formatModerationReason } from "@/features/admin/utils/moderation";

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
  const { resolve, isPending, error, lastOutcome } = useResolveReviewReport();
  const metadata = action !== null ? REPORT_ACTIONS[action] : null;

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

  if (!open || report === null || action === null || metadata === null) {
    return null;
  }

  return (
    <ModerationActionConfirmDialog
      open={open}
      reportId={report.reportId}
      testIdPrefix="review-report-confirm"
      entityLabel="review"
      title={metadata.label}
      description={
        metadata.irreversible
          ? "This is a destructive action and cannot be undone."
          : `This will change the report's status to ${metadata.sdkStatus}.`
      }
      summary={
        <>
          <p className="font-semibold">Offending review</p>
          <p>
            <span className="font-medium">{report.quizTitle}</span> — rated{" "}
            {report.rating}/5 by{" "}
            <span className="font-medium">{report.reviewerUsername}</span>.
          </p>
          {report.comment !== null && report.comment !== undefined ? (
            <p className="italic">&ldquo;{report.comment}&rdquo;</p>
          ) : null}
          <p className="pt-1 text-muted-foreground">
            Reason:{" "}
            <span className="font-medium text-foreground">
              {formatModerationReason(report.reason, "Reported review")}
            </span>
          </p>
        </>
      }
      requiresTypedConfirm={metadata.requiresTypedConfirm}
      confirmString={metadata.confirmString}
      isDestructive={metadata.irreversible}
      isPending={isPending}
      outcomeKind={(lastOutcome?.kind ?? null) as ModerationActionOutcome}
      outcomeError={lastOutcome?.cause ?? error ?? null}
      breadcrumbAction={metadata.breadcrumbAction}
      beforeSnapshot={beforeSnapshot}
      mutate={mutate}
      successToastBody="The review report action has been applied."
      errorToastTitle="Couldn't resolve review report"
      onClose={onClose}
    />
  );
}
