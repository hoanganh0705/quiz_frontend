"use client";

import { useCallback, useMemo } from "react";

import {
  ModerationActionConfirmDialog,
  type ModerationActionOutcome,
} from "@/features/admin/components/ModerationShared";
import { formatModerationReason } from "@/features/admin/utils/moderation";

import {
  COMMENT_REPORT_ACTIONS,
  type CommentReportConsumerAction,
} from "../action-enum";
import { useResolveCommentReport } from "../hooks/useResolveCommentReport";

import type { CommentReportDto } from "../admin-comment-report-types";

export interface CommentReportActionConfirmDialogProps {
  open: boolean;
  report: CommentReportDto | null;
  action: CommentReportConsumerAction | null;
  onClose: () => void;
}

export function CommentReportActionConfirmDialog({
  open,
  report,
  action,
  onClose,
}: CommentReportActionConfirmDialogProps): React.ReactElement | null {
  const { resolve, isPending, error, lastOutcome } = useResolveCommentReport();
  const metadata = action !== null ? COMMENT_REPORT_ACTIONS[action] : null;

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
    return await resolve(report.reportId, action);
  }, [report, action, resolve]);

  if (!open || report === null || action === null || metadata === null) {
    return null;
  }

  return (
    <ModerationActionConfirmDialog
      open={open}
      reportId={report.reportId}
      testIdPrefix="comment-report-confirm"
      entityLabel="comment"
      title={metadata.label}
      description={
        metadata.requiresCompanionHide
          ? "This will hide the reported comment from public view and mark the report as resolved. You can restore the comment later."
          : `This will update the report status to "${metadata.sdkStatus}".`
      }
      summary={
        <>
          <p className="font-semibold text-foreground">Reported comment</p>
          <p className="text-muted-foreground">
            Reason:{" "}
            <span className="font-medium text-foreground">
              {formatModerationReason(report.reason, "Reported comment")}
            </span>
          </p>
          {report.details ? (
            <p className="text-muted-foreground line-clamp-2">
              &ldquo;{report.details}&rdquo;
            </p>
          ) : null}
        </>
      }
      requiresTypedConfirm={metadata.requiresTypedConfirm}
      confirmString={metadata.confirmString}
      isDestructive={metadata.auditActionType === "destructive"}
      isPending={isPending}
      outcomeKind={(lastOutcome?.kind ?? null) as ModerationActionOutcome}
      outcomeError={lastOutcome?.cause ?? error ?? null}
      breadcrumbAction={metadata.breadcrumbAction}
      beforeSnapshot={beforeSnapshot}
      mutate={mutate}
      successToastBody="The comment moderation action has been applied."
      errorToastTitle="Couldn't resolve comment report"
      onClose={onClose}
    />
  );
}
