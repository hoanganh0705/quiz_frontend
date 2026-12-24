"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RotateCcw } from "lucide-react";

import { getUserCopy } from "@/lib/api/error-codes";
import { useToast } from "@/providers/ToastProvider";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import {
  AttemptBreakdown,
  markerForQuestion,
} from "@/features/attempts/components/AttemptBreakdown";
import { AttemptScoreHero } from "@/features/attempts/components/AttemptScoreHero";
import { AttemptWriteReviewCta } from "@/features/attempts/components/AttemptWriteReviewCta";
import { PracticeMissedDrillDialog } from "@/features/attempts/components/PracticeMissedDrillDialog";
import { useAttemptResult } from "@/features/attempts/hooks/useAttemptResult";
import { scoreSummaryFromResult } from "@/features/attempts/types/attempt-result.types";
import { useUser } from "@/features/users/store/user-store";
import { VipBadge, VipUpgradeDialog, useVipStatus } from "@/features/vip";

import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import type { AttemptScoreSummaryDto } from "@/features/attempts/types/attempt-result.types";

export type AttemptResultViewMode = "detail" | "result";

export interface AttemptResultViewProps {
  attemptId: string | null;
  mode?: AttemptResultViewMode;
  onNoResult?: (() => void) | undefined;
}

export function AttemptResultView({
  attemptId,
  mode = "result",
  onNoResult,
}: AttemptResultViewProps): React.ReactElement {
  const isDetail = mode === "detail";
  const testIdPrefix = isDetail ? "attempt-detail-page" : "attempt-result-page";
  const redirectRoute = isDetail ? "/quiz-history" : "/quizzes";

  const router = useRouter();
  const { push } = useToast();
  const user = useUser();
  const { data: vipStatus } = useVipStatus();
  const isVip = Boolean(user?.isVip || vipStatus?.isVip);
  const [practiceOpen, setPracticeOpen] = React.useState(false);
  const [vipUpgradeOpen, setVipUpgradeOpen] = React.useState(false);

  const { result, isLoading, hasResolved, error, refresh } = useAttemptResult({
    attemptId,
  });

  React.useEffect(() => {
    if (error === null) return;
    if (
      error.code === "ATTEMPT_NOT_FOUND" ||
      error.code === "ATTEMPT_FORBIDDEN"
    ) {
      const copy = getUserCopy(error.code);
      push({
        title: copy.title,
        body: copy.body,
        durationMs: 5000,
        variant: "error",
      });
      router.replace(redirectRoute);
    }
  }, [error, push, router, redirectRoute]);

  React.useEffect(() => {
    if (
      !isDetail &&
      hasResolved &&
      error === null &&
      result === null &&
      typeof onNoResult === "function"
    ) {
      onNoResult();
    }
  }, [isDetail, hasResolved, error, result, onNoResult]);

  if (attemptId === null || isLoading || (!hasResolved && error === null)) {
    return (
      <div
        className={`${PAGE_CONTAINER_CLASS} space-y-6`}
        data-testid={`${testIdPrefix}-skeleton`}
      >
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
        <div className="rounded-xl border border-border bg-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-5 w-40" />
          </div>
          <div className="flex items-baseline justify-between">
            <Skeleton className="h-12 w-36" />
            <Skeleton className="h-9 w-20 rounded-full" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error !== null) {
    if (!isDetail && error.code === "ATTEMPT_NOT_ACTIVE") {
      return (
        <div className={PAGE_CONTAINER_CLASS}>
          <section
            className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-3"
            aria-labelledby="attempt-result-not-active-heading"
            data-testid={`${testIdPrefix}-not-active`}
          >
            <h2
              id="attempt-result-not-active-heading"
              className="text-base font-semibold text-foreground"
            >
              Result ready
            </h2>
            <p className="text-sm text-muted-foreground">
              This attempt is no longer active. We are loading the result.
            </p>
          </section>
        </div>
      );
    }

    if (
      error.code === "ATTEMPT_NOT_FOUND" ||
      error.code === "ATTEMPT_FORBIDDEN"
    ) {
      return (
        <div
          className={`${PAGE_CONTAINER_CLASS} space-y-3`}
          data-testid={`${testIdPrefix}-redirecting`}
        >
          <p className="text-sm text-muted-foreground">Redirecting…</p>
        </div>
      );
    }

    if (error.code === "ATTEMPT_VALIDATION_FAILED") {
      const copy = getUserCopy("ATTEMPT_VALIDATION_FAILED");
      return (
        <div className={PAGE_CONTAINER_CLASS}>
          <section
            className="rounded-xl border border-destructive/40 bg-card p-6 shadow-xs space-y-3"
            aria-labelledby={`${testIdPrefix}-validation-heading`}
            data-testid={`${testIdPrefix}-validation`}
          >
            <h2
              id={`${testIdPrefix}-validation-heading`}
              className="text-base font-semibold text-foreground"
            >
              {copy.title}
            </h2>
            <p
              className="text-sm text-foreground"
              role="alert"
              data-testid={`${testIdPrefix}-validation-body`}
            >
              {copy.body}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void refresh();
                }}
                data-testid={`${testIdPrefix}-retry`}
              >
                Retry
              </Button>
              {isDetail ? (
                <Button type="button" variant="ghost" size="sm" asChild>
                  <Link href="/quiz-history">Back to history</Link>
                </Button>
              ) : null}
            </div>
          </section>
        </div>
      );
    }

    const copy = getUserCopy(error.code);
    return (
      <div className={PAGE_CONTAINER_CLASS}>
        <section
          className="rounded-xl border border-destructive/40 bg-card p-6 shadow-xs space-y-3"
          aria-labelledby={`${testIdPrefix}-error-heading`}
          data-testid={`${testIdPrefix}-error`}
        >
          <h2
            id={`${testIdPrefix}-error-heading`}
            className="text-base font-semibold text-foreground"
          >
            {copy.title}
          </h2>
          <p className="text-sm text-muted-foreground" role="alert">
            {copy.body}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void refresh();
              }}
              data-testid={`${testIdPrefix}-error-retry`}
            >
              Retry
            </Button>
            {isDetail ? (
              <Button type="button" variant="ghost" size="sm" asChild>
                <Link href="/quiz-history">Back to history</Link>
              </Button>
            ) : null}
          </div>
        </section>
      </div>
    );
  }

  if (result === null) {
    return (
      <div className={PAGE_CONTAINER_CLASS}>
        <section
          className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-3"
          aria-labelledby={`${testIdPrefix}-empty-heading`}
          data-testid={`${testIdPrefix}-empty`}
        >
          <h2
            id={`${testIdPrefix}-empty-heading`}
            className="text-base font-semibold text-foreground"
          >
            No result yet
          </h2>
          <p className="text-sm text-muted-foreground">
            {isDetail
              ? "The review for this attempt is not available yet."
              : "The review for this attempt is not ready. Keep the runner mounted and we'll surface the result as soon as it's available."}
          </p>
          {isDetail ? (
            <Button type="button" variant="ghost" size="sm" asChild>
              <Link href="/quiz-history">Back to history</Link>
            </Button>
          ) : null}
        </section>
      </div>
    );
  }

  const summary: AttemptScoreSummaryDto = scoreSummaryFromResult(result);
  const total = result.questions.length;
  const missedCount = result.questions.filter((q) => {
    const marker = markerForQuestion(q);
    return marker === "incorrect" || marker === "skipped";
  }).length;
  const pageTitle =
    summary.quizTitle?.trim() || (isDetail ? "Attempt details" : "Quiz results");
  const backHref = isDetail
    ? "/quiz-history"
    : result.quizSlug
      ? `/quizzes/${encodeURIComponent(result.quizSlug)}`
      : "/quizzes";
  const backLabel = isDetail
    ? "Back to history"
    : result.quizSlug
      ? "Back to quiz"
      : "Browse quizzes";

  return (
    <div
      className={`${PAGE_CONTAINER_CLASS} space-y-6`}
      data-testid={testIdPrefix}
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
          {pageTitle}
        </h1>
        <Button variant="outline" size="sm" asChild>
          <Link href={backHref}>
            <ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />
            {backLabel}
          </Link>
        </Button>
      </header>

      <AttemptScoreHero summary={summary} />

      {missedCount > 0 ? (
        <section
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-500/25 bg-card p-4 sm:p-5 shadow-xs"
          aria-label="Practice missed questions"
          data-testid="practice-missed-cta-card"
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-foreground">
                Practice Missed Questions
              </h2>
              {!isVip ? <VipBadge size="xs" /> : null}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Retry the{" "}
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {missedCount}
              </span>{" "}
              {missedCount === 1 ? "question" : "questions"} you missed or
              skipped in a focused zero-XP drill.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (isVip) {
                setPracticeOpen(true);
              } else {
                setVipUpgradeOpen(true);
              }
            }}
            data-testid="practice-missed-cta-btn"
          >
            <RotateCcw className="mr-1.5 size-4" aria-hidden="true" />
            Practice Missed ({missedCount})
          </Button>
        </section>
      ) : null}

      <AttemptBreakdown questions={result.questions} total={total} />
      {!isDetail ? (
        <AttemptWriteReviewCta
          quizId={result.quizId}
          quizSlug={result.quizSlug}
        />
      ) : null}

      {practiceOpen ? (
        <PracticeMissedDrillDialog
          attemptId={attemptId}
          open={practiceOpen}
          onOpenChange={setPracticeOpen}
          onVipRequired={() => setVipUpgradeOpen(true)}
        />
      ) : null}
      <VipUpgradeDialog
        open={vipUpgradeOpen}
        onOpenChange={setVipUpgradeOpen}
        trigger="practice-missed"
      />
    </div>
  );
}
