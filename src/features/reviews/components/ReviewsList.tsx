"use client";

import { Star } from "lucide-react";

import {
  ReviewItem,
  ReviewItemSkeleton,
} from "@/features/reviews/components/ReviewItem";
import { useQuizReviews } from "@/features/reviews/hooks/useQuizReviews";

import { ContentFeedbackListShell } from "@/components/primitives/ContentFeedbackListShell";

import type { MyReviewDto, ReviewDto } from "@/features/reviews/types";

export interface ReviewsListProps {
  quizId: string;

  currentUserId: string | null;

  ownerReview?: MyReviewDto | null;

  onOwnerDeleted?: () => void;

  className?: string;
}

const SKELETON_COUNT = 5;
const EMPTY_COPY = "Be the first to review.";

export function ReviewsList({
  quizId,
  currentUserId,
  ownerReview,
  onOwnerDeleted,
  className,
}: ReviewsListProps): React.ReactElement {
  const { items, isLoading, isLoadingMore, hasMore, loadMore, error, refresh } =
    useQuizReviews({ quizId });

  const ownerReviewId = ownerReview?.reviewId ?? null;

  return (
    <ContentFeedbackListShell
      as="section"
      aria-label="Reviews"
      testIdPrefix="reviews-list"
      quizId={quizId}
      className={className}
      isLoading={isLoading}
      itemCount={items.length}
      error={error}
      onRetry={() => void refresh()}
      errorFallbackTitle="Reviews unavailable"
      skeletonCount={SKELETON_COUNT}
      renderSkeleton={(idx) => <ReviewItemSkeleton key={idx} />}
      emptyIcon={<Star size={20} aria-hidden="true" />}
      emptyTitle={EMPTY_COPY}
      emptyDescription="Share what you liked and what could be better — your review will appear here."
      hasMore={hasMore}
      isLoadingMore={isLoadingMore}
      onLoadMore={() => void loadMore()}
      loadMoreLabel="Load more reviews"
      loadMoreClassName="pt-1"
      listWrapperClassName="flex flex-col gap-3"
      itemsClassName="gap-3"
      itemsTestId="reviews-list-items"
    >
      {(items as readonly ReviewDto[]).map((review) => (
        <ReviewItem
          key={review.reviewId}
          review={review}
          currentUserId={currentUserId}
          ownerReview={
            ownerReviewId === review.reviewId
              ? (ownerReview ?? undefined)
              : undefined
          }
          onDeleted={onOwnerDeleted}
        />
      ))}
    </ContentFeedbackListShell>
  );
}
