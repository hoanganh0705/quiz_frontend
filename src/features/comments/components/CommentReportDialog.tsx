"use client";

import { useReportComment } from "@/features/comments/hooks/useReportComment";

import {
  ReportContentDialog,
  type ContentReportReason,
} from "@/components/primitives/ReportContentDialog";

export type ReportReason = ContentReportReason;

export interface CommentReportDialogProps {
  commentId: string;
  isOpen: boolean;
  onClose: () => void;
  onReported?: () => void;
}

export function CommentReportDialog({
  commentId,
  isOpen,
  onClose,
  onReported,
}: CommentReportDialogProps) {
  const { report, isLoading, reported, isAlreadyReported, error } =
    useReportComment(commentId);

  return (
    <ReportContentDialog
      targetId={commentId}
      targetLabel="Comment"
      testIdPrefix="comment-report"
      detailsFieldSuffix="description"
      maxDetailsLength={500}
      detailsPlaceholder="Add context for the moderator (1-500 characters)."
      isOpen={isOpen}
      isLoading={isLoading}
      reported={reported}
      isAlreadyReported={isAlreadyReported}
      error={error}
      onSubmit={({ reason, details }) => {
        void report({ reason, description: details });
      }}
      onClose={onClose}
      onReported={onReported}
    />
  );
}
