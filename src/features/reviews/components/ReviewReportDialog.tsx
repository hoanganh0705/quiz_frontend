"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertTriangle, Send } from "lucide-react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/shared/utils/merge-class-names";

import { useReportReview } from "@/features/reviews/hooks/useReportReview";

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
import { Textarea } from "@/components/ui/Textarea";

import type { ReviewReportReason } from "@/features/reviews/services/reviews.service";

const REVIEW_REPORT_REASONS = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "misinformation", label: "Misinformation" },
  { value: "other", label: "Other" },
] as const;

const MAX_DETAILS = 2000;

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
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {isOpen ? (
        <ReviewReportDialogBody
          reviewId={reviewId}
          onClose={onClose}
          onReported={onReported}
        />
      ) : null}
    </AlertDialog>
  );
}

interface ReviewReportDialogBodyProps {
  reviewId: string;
  onClose: () => void;
  onReported?: () => void;
}

function ReviewReportDialogBody({
  reviewId,
  onClose,
  onReported,
}: ReviewReportDialogBodyProps) {
  const titleId = useId();
  const descriptionId = useId();
  const toast = useToast();
  const lastErrorRef = useRef<unknown>(null);

  const { report, isLoading, reported, isAlreadyReported, error } =
    useReportReview(reviewId);

  const [reason, setReason] = useState<ReviewReportReason | "">("");
  const [details, setDetails] = useState("");

  useEffect(() => {
    if (!error) {
      lastErrorRef.current = null;
      return;
    }
    if (lastErrorRef.current === error) return;
    lastErrorRef.current = error;
    pushErrorToast(toast, error, "Couldn't submit report");
  }, [error, toast]);

  useEffect(() => {
    if (reported && !isAlreadyReported) {
      toast.success(
        "Review reported",
        "Thanks — a moderator will review it shortly.",
      );
      onReported?.();

      const t = setTimeout(() => onClose(), 100);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [reported, isAlreadyReported, onReported, onClose, toast]);

  const trimmedDetails = details.trim();
  const detailsValid =
    trimmedDetails.length === 0 || trimmedDetails.length <= MAX_DETAILS;
  const submitDisabled = reason === "" || !detailsValid || isLoading;

  const submitCopy = useMemo(() => {
    if (error && isApiError(error)) {
      return getUserCopy(error.code);
    }
    return null;
  }, [error]);

  const handleSubmit = () => {
    if (submitDisabled) return;
    void report({
      reason,
      details: trimmedDetails === "" ? undefined : trimmedDetails,
    });
  };

  return (
    <AlertDialogContent
      className="sm:max-w-md"
      data-testid={`review-report-dialog-${reviewId}`}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <AlertDialogHeader>
        <AlertDialogTitle id={titleId}>Report Review</AlertDialogTitle>
        <AlertDialogDescription id={descriptionId}>
          Tell us why this review should be reviewed. A moderator will look at
          it as soon as possible.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`review-report-reason-${reviewId}`}
            className="text-sm font-medium text-foreground"
          >
            Reason
          </label>
          <select
            id={`review-report-reason-${reviewId}`}
            data-testid={`review-report-reason-${reviewId}`}
            value={reason}
            onChange={(e) =>
              setReason(e.currentTarget.value as ReviewReportReason | "")
            }
            className={cn(
              "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-xs transition-colors",
              "outline-none focus-visible:border-default focus-visible:ring-2 focus-visible:ring-ring/50",
            )}
            required
          >
            <option value="" disabled>
              Select a reason
            </option>
            {REVIEW_REPORT_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`review-report-details-${reviewId}`}
            className="text-sm font-medium text-foreground"
          >
            Additional details (optional)
          </label>
          <Textarea
            id={`review-report-details-${reviewId}`}
            data-testid={`review-report-details-${reviewId}`}
            value={details}
            onChange={(e) => setDetails(e.currentTarget.value)}
            placeholder="Add context for the moderator (up to 2000 characters)."
            rows={4}
            maxLength={MAX_DETAILS}
          />
          <div
            className={cn(
              "flex justify-end text-xs font-mono tabular-nums",
              trimmedDetails.length > MAX_DETAILS
                ? "text-destructive"
                : "text-muted-foreground",
            )}
            aria-live="polite"
          >
            {trimmedDetails.length} / {MAX_DETAILS}
          </div>
        </div>
      </div>

      {isAlreadyReported ? (
        <div
          role="status"
          data-testid={`review-report-already-${reviewId}`}
          className="flex items-start gap-2 rounded-lg border border-brand/25 bg-brand/10 p-3 text-sm text-foreground"
        >
          <AlertTriangle
            className="mt-0.5 shrink-0 text-brand"
            size={16}
            aria-hidden="true"
          />
          <span>
            You&apos;ve already reported this review. A moderator will review it
            shortly.
          </span>
        </div>
      ) : null}

      {error && submitCopy ? (
        <div
          role="alert"
          data-testid={`review-report-error-${reviewId}`}
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertTriangle
            className="mt-0.5 shrink-0"
            size={16}
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">{submitCopy.title}</p>
            <p>{submitCopy.body}</p>
          </div>
        </div>
      ) : null}

      <AlertDialogFooter>
        <AlertDialogCancel
          data-testid={`review-report-cancel-${reviewId}`}
          disabled={isLoading}
        >
          Cancel
        </AlertDialogCancel>
        <Button
          type="button"
          disabled={submitDisabled}
          aria-busy={isLoading || undefined}
          onClick={handleSubmit}
          data-testid={`review-report-submit-${reviewId}`}
        >
          <Send className="mr-1.5" size={14} aria-hidden="true" />
          Submit Report
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
