"use client";

import { useReportReview } from "@/features/reviews/hooks/useReportReview";

import { ReportContentDialog } from "@/components/primitives/ReportContentDialog";

export interface ReviewReportDialogProps {
  reviewId: string;
  isOpen: boolean;
  onClose: () => void;
  onReported?: () => void;
}

export function ReviewReportDialog({
  reviewId,
  isOpen,
  onClose,
  onReported,
}: ReviewReportDialogProps) {
  const { report, isLoading, reported, isAlreadyReported, error } =
    useReportReview(reviewId);

  return (
    <ReportContentDialog
      targetId={reviewId}
      targetLabel="Review"
      testIdPrefix="review-report"
      detailsFieldSuffix="details"
      maxDetailsLength={2000}
      detailsPlaceholder="Add context for the moderator (up to 2000 characters)."
      isOpen={isOpen}
      isLoading={isLoading}
      reported={reported}
      isAlreadyReported={isAlreadyReported}
      error={error}
      onSubmit={({ reason, details }) => {
        void report({ reason, details });
      }}
      onClose={onClose}
      onReported={onReported}
    />
  );
}
