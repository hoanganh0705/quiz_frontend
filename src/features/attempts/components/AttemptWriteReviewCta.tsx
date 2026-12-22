"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { StarIcon } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import { useReviewGate } from "@/features/reviews/hooks/useReviewGate";

import { Button } from "@/components/ui/Button";

export interface AttemptWriteReviewCtaProps {
  quizId: string | null;

  quizSlug: string | null;

  className?: string;
}

export function AttemptWriteReviewCta(
  props: AttemptWriteReviewCtaProps,
): React.ReactElement | null {
  const { quizId, quizSlug, className } = props;

  const router = useRouter();
  const { state } = useReviewGate({ quizId });

  if (quizId === null || quizSlug === null) return null;
  if (state.kind !== "eligible" && state.kind !== "existing-review") {
    return null;
  }

  const isExisting = state.kind === "existing-review";
  const label = isExisting ? "Edit your review" : "Write a review";
  const promptTitle = isExisting
    ? "Update your review"
    : "Enjoyed this quiz?";
  const promptBody = isExisting
    ? "You can revisit the quiz page anytime to update your rating or comment."
    : "Share a quick rating and comment to help other learners decide.";

  const onActivate = (): void => {
    router.push(`/quizzes/${encodeURIComponent(quizSlug)}`);
  };

  return (
    <section
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
      data-testid="attempt-write-review-cta"
    >
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-foreground">{promptTitle}</p>
        <p className="text-xs text-muted-foreground">{promptBody}</p>
      </div>
      <Button
        type="button"
        variant="default"
        onClick={onActivate}
        className="shrink-0"
        data-testid="attempt-write-review-cta-button"
      >
        <StarIcon className="mr-2 size-4" aria-hidden="true" />
        {label}
      </Button>
    </section>
  );
}
