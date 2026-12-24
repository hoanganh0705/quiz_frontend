"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import { AlertTriangle, Send } from "lucide-react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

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

import { cn } from "@/shared/utils/merge-class-names";

export const CONTENT_REPORT_REASONS = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "misinformation", label: "Misinformation" },
  { value: "other", label: "Other" },
] as const;

export type ContentReportReason =
  (typeof CONTENT_REPORT_REASONS)[number]["value"];

export interface ReportContentDialogProps {
  targetId: string;
  targetLabel: "Comment" | "Review";
  testIdPrefix: string;
  detailsFieldSuffix: "description" | "details";
  maxDetailsLength: number;
  detailsPlaceholder: string;
  isOpen: boolean;
  isLoading: boolean;
  reported: boolean;
  isAlreadyReported: boolean;
  error: unknown;
  onSubmit: (payload: {
    reason: ContentReportReason;
    details?: string;
  }) => void;
  onClose: () => void;
  onReported?: () => void;
}

export function ReportContentDialog(props: ReportContentDialogProps) {
  return (
    <AlertDialog
      open={props.isOpen}
      onOpenChange={(open) => !open && props.onClose()}
    >
      {props.isOpen ? <ReportContentDialogBody {...props} /> : null}
    </AlertDialog>
  );
}

function ReportContentDialogBody({
  targetId,
  targetLabel,
  testIdPrefix,
  detailsFieldSuffix,
  maxDetailsLength,
  detailsPlaceholder,
  isLoading,
  reported,
  isAlreadyReported,
  error,
  onSubmit,
  onClose,
  onReported,
}: ReportContentDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const toast = useToast();
  const lastErrorRef = useRef<unknown>(null);

  const [reason, setReason] = useState<ContentReportReason | "">("");
  const [details, setDetails] = useState("");
  const lowerLabel = targetLabel.toLowerCase();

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
        `${targetLabel} reported`,
        "Thanks — a moderator will review it shortly.",
      );
      onReported?.();

      const t = setTimeout(() => onClose(), 100);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [reported, isAlreadyReported, onReported, onClose, targetLabel, toast]);

  const trimmedDetails = details.trim();
  const detailsValid =
    trimmedDetails.length === 0 || trimmedDetails.length <= maxDetailsLength;
  const submitDisabled = reason === "" || !detailsValid || isLoading;

  const submitCopy = useMemo(() => {
    if (error && isApiError(error)) {
      return getUserCopy(error.code);
    }
    return null;
  }, [error]);

  const handleSubmit = () => {
    if (submitDisabled) return;
    onSubmit({
      reason,
      details: trimmedDetails === "" ? undefined : trimmedDetails,
    });
  };

  return (
    <AlertDialogContent
      className="sm:max-w-md"
      data-testid={`${testIdPrefix}-dialog-${targetId}`}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <AlertDialogHeader>
        <AlertDialogTitle id={titleId}>Report {targetLabel}</AlertDialogTitle>
        <AlertDialogDescription id={descriptionId}>
          Tell us why this {lowerLabel} should be reviewed. A moderator will
          look at it as soon as possible.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${testIdPrefix}-reason-${targetId}`}
            className="text-sm font-medium text-foreground"
          >
            Reason
          </label>
          <select
            id={`${testIdPrefix}-reason-${targetId}`}
            data-testid={`${testIdPrefix}-reason-${targetId}`}
            value={reason}
            onChange={(e) =>
              setReason(e.currentTarget.value as ContentReportReason | "")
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
            {CONTENT_REPORT_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${testIdPrefix}-${detailsFieldSuffix}-${targetId}`}
            className="text-sm font-medium text-foreground"
          >
            Additional details (optional)
          </label>
          <Textarea
            id={`${testIdPrefix}-${detailsFieldSuffix}-${targetId}`}
            data-testid={`${testIdPrefix}-${detailsFieldSuffix}-${targetId}`}
            value={details}
            onChange={(e) => setDetails(e.currentTarget.value)}
            placeholder={detailsPlaceholder}
            rows={4}
            maxLength={maxDetailsLength}
          />
          <div
            className={cn(
              "flex justify-end text-xs font-mono tabular-nums",
              trimmedDetails.length > maxDetailsLength
                ? "text-destructive"
                : "text-muted-foreground",
            )}
            aria-live="polite"
          >
            {trimmedDetails.length} / {maxDetailsLength}
          </div>
        </div>
      </div>

      {isAlreadyReported ? (
        <div
          role="status"
          data-testid={`${testIdPrefix}-already-${targetId}`}
          className="flex items-start gap-2 rounded-lg border border-brand/25 bg-brand/10 p-3 text-sm text-foreground"
        >
          <AlertTriangle
            className="mt-0.5 shrink-0 text-brand"
            size={16}
            aria-hidden="true"
          />
          <span>
            You&apos;ve already reported this {lowerLabel}. A moderator will
            review it shortly.
          </span>
        </div>
      ) : null}

      {error && submitCopy ? (
        <div
          role="alert"
          data-testid={`${testIdPrefix}-error-${targetId}`}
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
          data-testid={`${testIdPrefix}-cancel-${targetId}`}
          disabled={isLoading}
        >
          Cancel
        </AlertDialogCancel>
        <Button
          type="button"
          disabled={submitDisabled}
          aria-busy={isLoading || undefined}
          onClick={handleSubmit}
          data-testid={`${testIdPrefix}-submit-${targetId}`}
        >
          <Send className="mr-1.5" size={14} aria-hidden="true" />
          Submit Report
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
