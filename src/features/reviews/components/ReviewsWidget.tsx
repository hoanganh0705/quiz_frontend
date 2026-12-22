"use client";

import { Star } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useAuthSessionId } from "@/features/auth/hooks/use-auth-session-id";
import { ReviewForm } from "@/features/reviews/components/ReviewForm";
import { ReviewsList } from "@/features/reviews/components/ReviewsList";
import { useMyQuizReview } from "@/features/reviews/hooks/useMyQuizReview";

export interface ReviewsWidgetProps {
  quizId: string;

  onStartAttempt?: () => void;

  hasActiveAttempt?: boolean;

  isStartingAttempt?: boolean;

  startAttemptHref?: string;

  className?: string;
}

export function ReviewsWidget({
  quizId,
  onStartAttempt,
  hasActiveAttempt,
  isStartingAttempt,
  startAttemptHref,
  className,
}: ReviewsWidgetProps): React.ReactElement {
  const { bootstrapState } = useAuthSession();
  const currentUserId = useAuthSessionId();

  const { review: myReview } = useMyQuizReview({ quizId });

  const isAuthenticated = bootstrapState === "authenticated";

  return (
    <section
      className={cn("border-t border-border pt-8", className)}
      aria-label="Reviews section"
      data-testid="reviews-widget"
      data-quiz-id={quizId}
    >
      <header className="mb-5 flex items-center gap-2.5">
        <Star
          size={20}
          aria-hidden="true"
          className="text-amber-500 fill-amber-500/20 shrink-0"
        />
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Reviews
        </h2>
      </header>

      {isAuthenticated && !myReview ? (
        <div className="mb-6">
          <ReviewForm
            quizId={quizId}
            onStartAttempt={onStartAttempt}
            hasActiveAttempt={hasActiveAttempt}
            isStartingAttempt={isStartingAttempt}
            startAttemptHref={startAttemptHref}
            onCreateSuccess={() => {
              // The create flow's `invalidateReviewCaches` already
              // revalidates the list + gate; nothing else to do.
            }}
          />
        </div>
      ) : null}

      <ReviewsList
        quizId={quizId}
        currentUserId={currentUserId}
        ownerReview={myReview}
      />
    </section>
  );
}
