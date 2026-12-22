"use client";

import * as React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronRight,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";

import { isApiError } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import {
  checkAttemptMissedQuestion,
  getAttemptMissedQuestions,
} from "@/features/attempts/services/attempts.service";

import { cn } from "@/shared/utils/merge-class-names";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Progress } from "@/components/ui/Progress";

import type { CheckMissedQuestionResponse } from "@/features/attempts/types/practice-missed.types";

export interface PracticeMissedDrillDialogProps {
  attemptId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVipRequired?: () => void;
}

export function PracticeMissedDrillDialog({
  attemptId,
  open,
  onOpenChange,
  onVipRequired,
}: PracticeMissedDrillDialogProps): React.ReactElement {
  const toast = useToast();

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [selectedOptionId, setSelectedOptionId] = React.useState<string | null>(
    null,
  );
  const [checkResult, setCheckResult] =
    React.useState<CheckMissedQuestionResponse | null>(null);
  const [masteredCount, setMasteredCount] = React.useState(0);
  const [isCompleted, setIsCompleted] = React.useState(false);

  const resetDrill = React.useCallback(() => {
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setCheckResult(null);
    setMasteredCount(0);
    setIsCompleted(false);
  }, []);

  React.useEffect(() => {
    if (open) {
      resetDrill();
    }
  }, [open, attemptId, resetDrill]);

  const missedQuery = useQuery({
    queryKey: ["attempts", attemptId, "missed-questions"] as const,
    queryFn: () => getAttemptMissedQuestions(attemptId),
    enabled: open && Boolean(attemptId),
    retry: false,
  });

  React.useEffect(() => {
    if (!missedQuery.isError) return;
    if (
      isApiError(missedQuery.error) &&
      missedQuery.error.code === "VIP_REQUIRED_PRACTICE_MISSED"
    ) {
      onOpenChange(false);
      onVipRequired?.();
    }
  }, [missedQuery.isError, missedQuery.error, onOpenChange, onVipRequired]);

  const checkMutation = useMutation({
    mutationFn: (optionId: string) => {
      const question = missedQuery.data?.questions[currentIndex];
      if (!question) {
        return Promise.reject(new Error("Question unavailable"));
      }
      return checkAttemptMissedQuestion(attemptId, {
        questionId: question.questionId,
        selectedOptionId: optionId,
      });
    },
    onSuccess: (data) => {
      setCheckResult(data);
      if (data.isCorrect) {
        setMasteredCount((prev) => prev + 1);
      }
    },
    onError: (err) => {
      if (isApiError(err) && err.code === "VIP_REQUIRED_PRACTICE_MISSED") {
        onOpenChange(false);
        onVipRequired?.();
        return;
      }
      pushErrorToast(toast, err, "Couldn't check answer");
    },
  });

  const questions = missedQuery.data?.questions ?? [];
  const totalMissed = questions.length;
  const currentQuestion = questions[currentIndex];

  const handleCheck = () => {
    if (!selectedOptionId || checkResult !== null || checkMutation.isPending) {
      return;
    }
    checkMutation.mutate(selectedOptionId);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= totalMissed) {
      setIsCompleted(true);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOptionId(null);
    setCheckResult(null);
  };

  const progressPercent =
    totalMissed > 0
      ? Math.round(
          ((isCompleted ? totalMissed : currentIndex + (checkResult ? 1 : 0)) /
            totalMissed) *
            100,
        )
      : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-xl rounded-xl max-h-[90vh] overflow-y-auto"
        data-testid="practice-missed-dialog"
      >
        <DialogHeader className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle className="text-lg font-bold tracking-tight flex items-center gap-2">
              <RotateCcw
                className="h-4 w-4 text-blue-600 dark:text-indigo-400"
                aria-hidden="true"
              />
              Practice Missed Questions
            </DialogTitle>
            <Badge
              variant="secondary"
              className="rounded-full font-mono text-[11px] tabular-nums"
              data-testid="practice-missed-zero-xp-badge"
            >
              Practice Mode · 0 XP
            </Badge>
          </div>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
            Focused retry drill on questions you missed or skipped. Zero XP,
            streak, or leaderboard impact.
          </DialogDescription>
        </DialogHeader>

        {missedQuery.isLoading ? (
          <div
            className="flex flex-col items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
            data-testid="practice-missed-loading"
          >
            <Loader2 className="h-5 w-5 animate-spin text-brand" />
            <span>Loading missed questions…</span>
          </div>
        ) : missedQuery.isError ? (
          <div
            className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm"
            role="alert"
            data-testid="practice-missed-error"
          >
            <p className="font-medium text-destructive">
              Couldn&apos;t load missed questions
            </p>
            <p className="text-xs text-muted-foreground">
              Please retry in a moment.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void missedQuery.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : totalMissed === 0 ? (
          <div
            className="space-y-3 py-6 text-center"
            data-testid="practice-missed-empty"
          >
            <CheckCircle2
              className="mx-auto h-9 w-9 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-foreground">
              Perfect score — no missed questions to drill!
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </div>
        ) : isCompleted ? (
          <div
            className="space-y-5 py-4 text-center"
            data-testid="practice-missed-summary"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold tabular-nums text-foreground">
                {masteredCount} / {totalMissed} mastered
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Drill complete — 0 XP awarded (practice only).
              </p>
            </div>
            <DialogFooter className="sm:justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={resetDrill}
                data-testid="practice-missed-retry-btn"
              >
                <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Practice Again
              </Button>
              <Button
                type="button"
                onClick={() => onOpenChange(false)}
                data-testid="practice-missed-done-btn"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : currentQuestion ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span
                  className="font-mono font-semibold tabular-nums text-foreground"
                  data-testid="practice-missed-step"
                >
                  Question {currentIndex + 1} of {totalMissed}
                </span>
                <span className="font-mono tabular-nums">
                  Original #{currentQuestion.position}
                </span>
              </div>
              <Progress
                value={progressPercent}
                aria-label="Practice drill progress"
                className="h-1.5"
              />
            </div>

            <p
              className="text-sm sm:text-base font-semibold leading-relaxed text-foreground"
              data-testid="practice-missed-question-text"
            >
              {currentQuestion.questionText}
            </p>

            <div className="grid gap-2.5" role="radiogroup">
              {[...currentQuestion.options]
                .sort((a, b) => a.position - b.position)
                .map((opt) => {
                  const isSelected = selectedOptionId === opt.optionId;
                  const isPreviouslyPicked =
                    currentQuestion.previousSelectedOptionId === opt.optionId;
                  const isCorrectOption =
                    checkResult?.correctOptionId === opt.optionId;
                  const isWrongSelected =
                    checkResult !== null && isSelected && !checkResult.isCorrect;

                  return (
                    <button
                      key={opt.optionId}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={checkResult !== null || checkMutation.isPending}
                      onClick={() => setSelectedOptionId(opt.optionId)}
                      data-testid={`practice-missed-option-${opt.optionId}`}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-left text-sm transition-all cursor-pointer",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        checkResult === null &&
                          (isSelected
                            ? "border-brand bg-brand/10 font-semibold text-foreground ring-1 ring-brand/30"
                            : "border-border bg-background hover:border-brand/50 hover:bg-muted/30"),
                        checkResult !== null &&
                          isCorrectOption &&
                          "border-emerald-500/60 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 font-semibold",
                        isWrongSelected &&
                          "border-rose-500/60 bg-rose-500/10 text-rose-900 dark:text-rose-200 font-semibold",
                        checkResult !== null &&
                          !isCorrectOption &&
                          !isWrongSelected &&
                          "border-border/60 bg-muted/20 text-muted-foreground opacity-70",
                        (checkResult !== null || checkMutation.isPending) &&
                          "cursor-default",
                      )}
                    >
                      <span className="wrap-break-word">{opt.value}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isPreviouslyPicked && checkResult === null ? (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            Previous pick
                          </span>
                        ) : null}
                        {checkResult !== null && isCorrectOption ? (
                          <CheckCircle2
                            className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : null}
                        {isWrongSelected ? (
                          <XCircle
                            className="h-4 w-4 text-rose-600 dark:text-rose-400"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
            </div>

            {checkResult ? (
              <div
                className="space-y-2 rounded-lg border border-border/60 bg-muted/35 p-3.5 text-xs leading-relaxed"
                data-testid="practice-missed-feedback"
              >
                <p
                  className={cn(
                    "font-semibold flex items-center gap-1.5",
                    checkResult.isCorrect
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-700 dark:text-rose-400",
                  )}
                >
                  {checkResult.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Correct! Nice recovery.
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Not quite — review the explanation below.
                    </>
                  )}
                </p>

                {checkResult.questionExplanation ? (
                  <p className="text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      Explanation:{" "}
                    </span>
                    {checkResult.questionExplanation}
                  </p>
                ) : null}

                {checkResult.optionExplanations
                  .filter((o) => Boolean(o.explanation?.trim()))
                  .map((o) => (
                    <p
                      key={o.optionId}
                      className={
                        o.isCorrect
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-muted-foreground"
                      }
                    >
                      <span className="font-semibold">
                        {o.isCorrect ? "Correct answer: " : "Note: "}
                      </span>
                      {o.explanation}
                    </p>
                  ))}
              </div>
            ) : null}

            <DialogFooter className="pt-2">
              {checkResult === null ? (
                <Button
                  type="button"
                  disabled={!selectedOptionId || checkMutation.isPending}
                  onClick={handleCheck}
                  data-testid="practice-missed-check-btn"
                >
                  {checkMutation.isPending ? (
                    <Loader2
                      className="h-4 w-4 mr-1.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  Check Answer
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleNext}
                  data-testid="practice-missed-next-btn"
                >
                  {currentIndex + 1 >= totalMissed
                    ? "View Summary"
                    : "Next Question"}
                  <ChevronRight className="h-4 w-4 ml-1" aria-hidden="true" />
                </Button>
              )}
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
