"use client";

import { useCallback } from "react";
import { notFound, useRouter } from "next/navigation";

import {
  PAGE_CONTAINER_CLASS,
  PAGE_GUTTER_CLASS,
} from "@/shared/layout/constants";

import { getUserCopy } from "@/lib/api/error-codes";
import { useToast } from "@/providers/ToastProvider";

import { useActiveAttempt } from "@/features/attempts/hooks/useActiveAttempt";
import { useStartAttempt } from "@/features/attempts/hooks/useStartAttempt";
import { CommentsWidget } from "@/features/comments/components/CommentsWidget";
import { useQuizAggregate } from "@/features/quizzes/hooks/useQuizAggregate";
import { ReviewsWidget } from "@/features/reviews/components/ReviewsWidget";

import { Button } from "@/components/ui/Button";

import { QuizByline, type PublicAuthorSummary } from "./QuizByline";
import { QuizCtaStrip } from "./QuizCtaStrip";
import { QuizDescription } from "./QuizDescription";
import { QuizDetailPageSkeleton } from "./QuizDetailPageSkeleton";
import { QuizHeader } from "./QuizHeader";
import { QuizMetadataRow } from "./QuizMetadataRow";
import { QuizRelatedQuizzes } from "./QuizRelatedQuizzes";

export interface QuizDetailPageProps {
  idOrSlug: string;
}

export function QuizDetailPage({ idOrSlug }: QuizDetailPageProps) {
  const router = useRouter();
  const { push } = useToast();
  const aggregate = useQuizAggregate(idOrSlug);
  const loadedQuiz = aggregate.quiz;

  const { attempt: activeAttempt } = useActiveAttempt({
    quizId: loadedQuiz?.quizId ?? null,
  });

  const startAttemptHook = useStartAttempt({
    quizId: loadedQuiz?.quizId ?? null,
    quizVersionId: loadedQuiz?.publishedVersion?.quizVersionId ?? null,
  });

  const handleStartAttempt = useCallback(async () => {
    const attemptSlug = loadedQuiz?.slug || idOrSlug;
    if (activeAttempt !== null) {
      router.push(`/quizzes/${encodeURIComponent(attemptSlug)}/attempt`);
      return;
    }
    const outcome = await startAttemptHook.start();
    if (outcome.kind === "success" || outcome.kind === "already_started") {
      router.push(`/quizzes/${encodeURIComponent(attemptSlug)}/attempt`);
      return;
    }
    if (outcome.kind === "quiz_unpublished") {
      const copy = getUserCopy("ATTEMPT_QUIZ_NOT_PUBLISHED");
      push({
        title: copy.title,
        body: copy.body,
        durationMs: 5000,
        variant: "error",
      });
      return;
    }
    if (outcome.kind === "retryable") {
      const copy = getUserCopy(outcome.error.code ?? "GLOBAL_INTERNAL_ERROR");
      push({
        title: copy.title,
        body: copy.body,
        durationMs: 5000,
        variant: "error",
      });
    }
  }, [activeAttempt, idOrSlug, loadedQuiz?.slug, push, router, startAttemptHook]);

  if (aggregate.notFound) {
    notFound();
  }

  if (aggregate.isLoading) {
    return <QuizDetailPageSkeleton />;
  }

  if (aggregate.error || !aggregate.quiz) {
    return (
      <div
        className={`${PAGE_GUTTER_CLASS} min-h-[60vh] overflow-x-hidden py-4 md:py-8 lg:py-12`}
        data-testid="quiz-detail-page-error"
      >
        <div
          className="rounded-2xl border-2 border-destructive bg-card p-4 brutal-shadow-sm sm:p-5"
          role="alert"
        >
          <p className="font-semibold text-foreground">
            We couldn&apos;t load this quiz
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Please try again. Your other pages are unaffected.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4 min-w-24"
            onClick={() => void aggregate.retry()}
            disabled={aggregate.isRetrying}
            data-testid="quiz-detail-retry"
          >
            {aggregate.isRetrying ? "Retrying…" : "Retry"}
          </Button>
        </div>
      </div>
    );
  }

  const quiz = aggregate.quiz;
  const stats = aggregate.stats;

  const authorSummary: PublicAuthorSummary | null = quiz.creator
    ? {
        userId: quiz.creator.userId,
        handle:
          quiz.creator.displayName?.trim() ||
          quiz.creator.username ||
          "Creator",
        avatarUrl: quiz.creator.avatarUrl ?? null,
      }
    : null;

  return (
    <div
      className={`${PAGE_CONTAINER_CLASS} overflow-x-hidden`}
      data-testid="quiz-detail-page"
      data-quiz-id={quiz.quizId}
    >
      <QuizHeader quiz={aggregate.playerQuiz!}>
        <div className="flex flex-col gap-3 pt-2">
          <QuizByline author={authorSummary} />
          <QuizMetadataRow
            quiz={aggregate.playerQuiz!}
            stats={stats}
            isStatsLoading={false}
          />
        </div>
      </QuizHeader>

      <QuizCtaStrip
        quizId={quiz.quizId}
        quizVersionId={quiz.publishedVersion?.quizVersionId ?? null}
        idOrSlug={idOrSlug}
        className="mt-6"
      />

      <QuizDescription
        description={quiz.description ?? null}
        className="mt-6"
      />

      <QuizRelatedQuizzes idOrSlug={idOrSlug} className="mt-12" />

      <ReviewsWidget
        quizId={quiz.quizId}
        className="mt-12"
        onStartAttempt={() => void handleStartAttempt()}
        hasActiveAttempt={activeAttempt !== null}
        isStartingAttempt={startAttemptHook.isPending}
        startAttemptHref={`/quizzes/${encodeURIComponent(quiz.slug || idOrSlug)}/attempt`}
      />

      <CommentsWidget quizId={quiz.quizId} />
    </div>
  );
}
