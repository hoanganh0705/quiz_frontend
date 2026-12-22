"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertTriangle, Send } from "lucide-react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/shared/utils/merge-class-names";

import { useReportComment } from "@/features/comments/hooks/useReportComment";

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

const REPORT_REASONS = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "misinformation", label: "Misinformation" },
  { value: "other", label: "Other" },
] as const;

type ReportReason = (typeof REPORT_REASONS)[number]["value"];

const MAX_DESCRIPTION = 500;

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
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {isOpen ? (
        <CommentReportDialogBody
          commentId={commentId}
          onClose={onClose}
          onReported={onReported}
        />
      ) : null}
    </AlertDialog>
  );
}

interface CommentReportDialogBodyProps {
  commentId: string;
  onClose: () => void;
  onReported?: () => void;
}

function CommentReportDialogBody({
  commentId,
  onClose,
  onReported,
}: CommentReportDialogBodyProps) {
  const titleId = useId();
  const descriptionId = useId();
  const toast = useToast();
  const lastErrorRef = useRef<unknown>(null);

  const { report, isLoading, reported, isAlreadyReported, error } =
    useReportComment(commentId);

  const [reason, setReason] = useState<ReportReason | "">("");
  const [description, setDescription] = useState("");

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
        "Comment reported",
        "Thanks — a moderator will review it shortly.",
      );
      onReported?.();

      const t = setTimeout(() => onClose(), 100);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [reported, isAlreadyReported, onReported, onClose, toast]);

  const trimmedDescription = description.trim();
  const descriptionValid =
    trimmedDescription.length === 0 ||
    trimmedDescription.length <= MAX_DESCRIPTION;
  const submitDisabled = reason === "" || !descriptionValid || isLoading;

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
      description: trimmedDescription === "" ? undefined : trimmedDescription,
    });
  };

  return (
    <AlertDialogContent
      className="sm:max-w-md"
      data-testid={`comment-report-dialog-${commentId}`}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <AlertDialogHeader>
        <AlertDialogTitle id={titleId}>Report Comment</AlertDialogTitle>
        <AlertDialogDescription id={descriptionId}>
          Tell us why this comment should be reviewed. A moderator will look at
          it as soon as possible.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`comment-report-reason-${commentId}`}
            className="text-sm font-medium text-foreground"
          >
            Reason
          </label>
          <select
            id={`comment-report-reason-${commentId}`}
            data-testid={`comment-report-reason-${commentId}`}
            value={reason}
            onChange={(e) =>
              setReason(e.currentTarget.value as ReportReason | "")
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
            {REPORT_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`comment-report-description-${commentId}`}
            className="text-sm font-medium text-foreground"
          >
            Additional details (optional)
          </label>
          <Textarea
            id={`comment-report-description-${commentId}`}
            data-testid={`comment-report-description-${commentId}`}
            value={description}
            onChange={(e) => setDescription(e.currentTarget.value)}
            placeholder="Add context for the moderator (1-500 characters)."
            rows={4}
            maxLength={MAX_DESCRIPTION}
          />
          <div
            className={cn(
              "flex justify-end text-xs font-mono tabular-nums",
              trimmedDescription.length > MAX_DESCRIPTION
                ? "text-destructive"
                : "text-muted-foreground",
            )}
            aria-live="polite"
          >
            {trimmedDescription.length} / {MAX_DESCRIPTION}
          </div>
        </div>
      </div>

      {isAlreadyReported ? (
        <div
          role="status"
          data-testid={`comment-report-already-${commentId}`}
          className="flex items-start gap-2 rounded-lg border border-brand/25 bg-brand/10 p-3 text-sm text-foreground"
        >
          <AlertTriangle
            className="mt-0.5 shrink-0 text-brand"
            size={16}
            aria-hidden="true"
          />
          <span>
            You&apos;ve already reported this comment. A moderator will review
            it shortly.
          </span>
        </div>
      ) : null}

      {error && submitCopy ? (
        <div
          role="alert"
          data-testid={`comment-report-error-${commentId}`}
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
          data-testid={`comment-report-cancel-${commentId}`}
          disabled={isLoading}
        >
          Cancel
        </AlertDialogCancel>
        <Button
          type="button"
          disabled={submitDisabled}
          aria-busy={isLoading || undefined}
          onClick={handleSubmit}
          data-testid={`comment-report-submit-${commentId}`}
        >
          <Send className="mr-1.5" size={14} aria-hidden="true" />
          Submit Report
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}

export type { ReportReason };
