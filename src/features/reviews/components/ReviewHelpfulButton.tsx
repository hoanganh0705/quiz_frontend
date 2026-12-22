"use client";

import * as React from "react";
import { ThumbsUp } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import { Button } from "@/components/ui/Button";

export interface ReviewHelpfulButtonProps {
  reviewId: string;

  helpfulCount: number;

  viewerMarkedHelpful: boolean;

  isPending: boolean;

  isOwner?: boolean;

  isAuthenticated?: boolean;

  onToggle: () => void;

  className?: string;

  ariaLabel?: string;
}

export function ReviewHelpfulButton({
  reviewId,
  helpfulCount,
  viewerMarkedHelpful,
  isPending,
  isOwner = false,
  isAuthenticated = true,
  onToggle,
  className,
  ariaLabel,
}: ReviewHelpfulButtonProps): React.ReactElement {
  if (isOwner || !isAuthenticated) {
    return (
      <span
        aria-label={`${helpfulCount} people found this helpful`}
        data-testid={`review-helpful-count-${reviewId}`}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-xs font-mono tabular-nums text-muted-foreground",
          className,
        )}
      >
        <ThumbsUp aria-hidden="true" className="size-3" />
        <span>{helpfulCount}</span>
      </span>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onToggle}
      disabled={isPending}
      aria-pressed={viewerMarkedHelpful}
      aria-busy={isPending || undefined}
      aria-label={ariaLabel ?? `Helpful (${helpfulCount})`}
      data-testid={`review-helpful-button-${reviewId}`}
      className={cn(
        "h-7 gap-1.5 rounded-full border px-2.5 text-xs font-mono tabular-nums transition-colors",
        viewerMarkedHelpful
          ? "border-brand/30 bg-brand/12 text-brand hover:bg-brand/18 hover:text-brand"
          : "border-border/70 bg-muted/25 text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <ThumbsUp
        aria-hidden="true"
        className={cn(
          "size-3 transition-colors",
          viewerMarkedHelpful ? "fill-current" : "",
        )}
      />
      <span aria-hidden="true">{helpfulCount}</span>
    </Button>
  );
}
