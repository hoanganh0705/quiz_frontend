"use client";

import { useEffect, useRef, useState } from "react";
import { Flag, Star } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { formatRelativeTime } from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

import { ReviewEditInline } from "@/features/reviews/components/ReviewEditInline";
import { ReviewHelpfulButton } from "@/features/reviews/components/ReviewHelpfulButton";
import { ReviewReportDialog } from "@/features/reviews/components/ReviewReportDialog";
import { useHelpfulReview } from "@/features/reviews/hooks/useHelpfulReview";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import type { MyReviewDto, ReviewDto } from "@/features/reviews/types";

export interface ReviewItemProps {
  review: ReviewDto;

  currentUserId: string | null;

  ownerReview?: MyReviewDto;

  className?: string;

  onDeleted?: () => void;
}

const MAX_COMMENT_LENGTH = 2000;

export function ReviewItem({
  review,
  currentUserId,
  ownerReview,
  onDeleted,
  className,
}: ReviewItemProps): React.ReactElement {
  const isOwner =
    typeof currentUserId === "string" && currentUserId === review.userId;

  const helpfulCount = review.helpfulCount;

  const isAuthenticated = typeof currentUserId === "string";

  const toast = useToast();
  const lastHelpfulErrorRef = useRef<unknown>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reported, setReported] = useState(false);

  const helpful = useHelpfulReview({
    quizId: review.quizId,
    reviewId: review.reviewId,
    initialViewerMarkedHelpful: review.viewerMarkedHelpful ?? false,
  });

  useEffect(() => {
    if (!helpful.lastError) {
      lastHelpfulErrorRef.current = null;
      return;
    }
    if (lastHelpfulErrorRef.current === helpful.lastError) return;
    lastHelpfulErrorRef.current = helpful.lastError;
    pushErrorToast(
      toast,
      helpful.lastError.cause,
      "Couldn't update helpful vote",
    );
  }, [helpful.lastError, toast]);

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-xs",
        className,
      )}
      data-testid={`review-item-${review.reviewId}`}
      data-owner={isOwner ? "true" : undefined}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar className="size-8 shrink-0">
            {review.userAvatarUrl ? (
              <AvatarImage
                src={review.userAvatarUrl}
                alt={`${review.username} avatar`}
              />
            ) : null}
            <AvatarFallback className="text-xs font-medium">
              {initialsFor(review.username)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="truncate text-sm font-semibold text-foreground"
                data-testid={`review-item-author-${review.reviewId}`}
              >
                {review.username}
              </span>
              {isOwner ? (
                <span className="rounded-full bg-brand/12 px-2 py-0.5 text-2xs font-semibold text-brand">
                  you
                </span>
              ) : null}
            </div>
            <time
              dateTime={review.createdAt}
              className="text-xs text-muted-foreground tabular-nums"
              data-testid={`review-item-date-${review.reviewId}`}
            >
              {formatRelativeTime(review.createdAt)}
            </time>
          </div>
        </div>
        <div
          className="flex shrink-0 items-center gap-0.5"
          aria-label={`${review.rating} out of 5 stars`}
          data-testid={`review-item-rating-${review.reviewId}`}
        >
          {Array.from({ length: 5 }, (_, idx) => {
            const filled = idx < review.rating;
            return (
              <Star
                key={idx}
                size={16}
                className={
                  filled
                    ? "fill-amber-400 text-amber-400"
                    : "fill-transparent text-muted-foreground/40"
                }
                aria-hidden="true"
              />
            );
          })}
        </div>
      </header>

      {review.comment && review.comment.trim().length > 0 ? (
        <p
          className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-foreground"
          data-testid={`review-item-body-${review.reviewId}`}
        >
          {clampReviewText(review.comment, MAX_COMMENT_LENGTH)}
        </p>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        {isOwner ? (
          ownerReview ? (
            <ReviewEditInline
              review={ownerReview}
              variant="embedded"
              onDeleted={onDeleted}
            />
          ) : null
        ) : (
          <>
            <ReviewHelpfulButton
              reviewId={review.reviewId}
              helpfulCount={helpfulCount}
              viewerMarkedHelpful={helpful.viewerMarkedHelpful}
              isPending={helpful.isPending}
              isOwner={isOwner}
              isAuthenticated={isAuthenticated}
              onToggle={() => {
                void helpful.toggle();
              }}
            />
            {isAuthenticated ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={reported}
                onClick={() => setReportOpen(true)}
                data-testid={`review-item-report-${review.reviewId}`}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
              >
                <Flag className="mr-1 size-3.5" aria-hidden="true" />
                {reported ? "Reported" : "Report"}
              </Button>
            ) : null}
          </>
        )}
      </footer>

      {isAuthenticated && !isOwner ? (
        <ReviewReportDialog
          reviewId={review.reviewId}
          isOpen={reportOpen}
          onClose={() => setReportOpen(false)}
          onReported={() => setReported(true)}
        />
      ) : null}
    </article>
  );
}

function initialsFor(name: string): string {
  if (!name) return "?";
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? "";
  const last = parts[parts.length - 1]?.[0] ?? "";
  return (first + last).toUpperCase();
}

function clampReviewText(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function ReviewItemSkeleton({
  className,
}: {
  className?: string;
}): React.ReactElement {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-xs",
        className,
      )}
      data-testid="review-item-skeleton"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
        <Skeleton className="h-4 w-20" />
      </div>
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-11/12" />
      <Skeleton className="h-3.5 w-2/3" />
    </div>
  );
}
