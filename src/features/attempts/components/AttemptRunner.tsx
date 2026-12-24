"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import { ApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/shared/utils/merge-class-names";

import {
  useAttemptRunner,
  type UseAttemptRunnerParams,
} from "@/features/attempts/hooks/useAttemptRunner";

import { AttemptAbandonDialog } from "./AttemptAbandonDialog";
import { AttemptHeader } from "./AttemptHeader";
import { AttemptQuestionCard } from "./AttemptQuestionCard";
import { CompleteQuizButton, RunnerSkeleton } from "./AttemptRunnerFooter";

import type { AnswerSelection } from "../types";

export type AttemptRunnerProps = UseAttemptRunnerParams;

export function AttemptRunner(props: AttemptRunnerProps): React.ReactElement {
  const runner = useAttemptRunner(props);
  const router = useRouter();
  const toast = useToast();
  const { push } = toast;

  const [abandonOpen, setAbandonOpen] = React.useState(false);
  const [activeQuestionIndex, setActiveQuestionIndex] = React.useState(0);

  const handleKeyboardComplete = React.useCallback(async () => {
    try {
      await runner.completeQuiz();
    } catch (err) {
      pushErrorToast(toast, err, "Couldn't submit quiz");
    }
  }, [runner, toast]);

  const isQuestionAnswered = React.useCallback(
    (questionId: string) =>
      Boolean(runner.drafts[questionId] || runner.submittedAnswers[questionId]),
    [runner.drafts, runner.submittedAnswers],
  );

  React.useEffect(() => {
    if (runner.status !== "in_progress" && runner.status !== "submitting")
      return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "BUTTON" ||
          target.isContentEditable)
      ) {
        return;
      }

      const total = runner.questions.length;
      if (total === 0) return;

      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setActiveQuestionIndex((prev) => Math.min(prev + 1, total - 1));
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setActiveQuestionIndex((prev) => Math.max(prev - 1, 0));
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        const optionIndex = parseInt(e.key, 10) - 1;
        const currentQ = runner.questions[activeQuestionIndex];
        if (currentQ?.answerOptions && currentQ.answerOptions[optionIndex]) {
          e.preventDefault();
          const targetOpt = currentQ.answerOptions[optionIndex];
          const isTrueFalse = currentQ.answerOptions.length <= 2;
          const selection: AnswerSelection = isTrueFalse
            ? {
                kind: "true_false",
                questionId: currentQ.questionId,
                value: targetOpt.value?.toLowerCase() === "true",
              }
            : {
                kind: "multiple_choice",
                questionId: currentQ.questionId,
                selectedOptionIds: [targetOpt.optionId],
              };
          runner.updateDraft(selection);
          void runner.selectAnswer(currentQ, selection);
        }
      } else if (e.key === "Enter") {
        const isAll =
          runner.questions.length > 0 &&
          runner.questions.every((q) => isQuestionAnswered(q.questionId));

        if (isAll && activeQuestionIndex === total - 1) {
          e.preventDefault();
          void handleKeyboardComplete();
        } else if (activeQuestionIndex < total - 1) {
          e.preventDefault();
          setActiveQuestionIndex((prev) => prev + 1);
        } else if (isAll) {
          e.preventDefault();
          void handleKeyboardComplete();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [runner, activeQuestionIndex, isQuestionAnswered, handleKeyboardComplete]);

  React.useEffect(() => {
    if (!runner.navigation) return;
    const intent = runner.navigation;
    if (intent.kind === "push_attempt") {
      router.push(intent.href);
    } else if (intent.kind === "push_quiz") {
      router.push(intent.href);
    } else if (intent.kind === "replace_login") {
      router.replace(intent.href);
    }
    runner.consumeNavigation();
  }, [runner, router]);

  React.useEffect(() => {
    if (!runner.error) return;
    const code = (runner.error as ApiError).code;
    const copy = getUserCopy(code ?? "ATTEMPT_UNKNOWN");
    push({
      title: copy.title,
      body: copy.body,
      durationMs: 5000,
      variant: "error",
    });
  }, [runner.error, push]);

  if (!runner.hasHydrated && runner.isActiveLoading) {
    return <RunnerSkeleton />;
  }

  if (runner.status === "idle" && !runner.activeAttempt) {
    return (
      <div
        className="mx-auto max-w-3xl p-4 text-sm text-muted-foreground"
        data-testid="attempt-runner-no-active"
      >
        No active attempt. Return to the quiz page to start one.
      </div>
    );
  }

  if (runner.status === "abandoned") {
    return (
      <div
        className="mx-auto max-w-3xl space-y-4 p-4"
        data-testid="attempt-runner-abandoned"
      >
        <AttemptHeader
          title={props.idOrSlug ?? "Attempt"}
          status="abandoned"
          onAbandon={() => undefined}
        />
        <p className="text-sm text-muted-foreground">
          This attempt was abandoned. You can return to the quiz page to start a
          new attempt.
        </p>
      </div>
    );
  }

  if (runner.status === "completed") {
    return (
      <div
        className="mx-auto max-w-3xl p-4 text-sm text-muted-foreground"
        data-testid="attempt-runner-completed"
      >
        Attempt completed. Results will be available shortly.
      </div>
    );
  }

  const totalQuestions = runner.totalQuestions;
  const answeredCount = runner.questions.filter((q) =>
    isQuestionAnswered(q.questionId),
  ).length;
  const allAnswered = answeredCount >= totalQuestions && totalQuestions > 0;

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4"
      data-testid="attempt-runner"
    >
      <AttemptHeader
        title={props.idOrSlug ?? "Attempt"}
        status={runner.status}
        onAbandon={() => setAbandonOpen(true)}
      />

      {/* Progress indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-mono font-medium tabular-nums">
            {answeredCount} / {totalQuestions} answered
          </span>
        </div>
        <Progress
          value={totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0}
          className="h-2 w-full bg-muted [&_[data-slot=progress-indicator]]:bg-brand"
        />
      </div>

      {/* Question minimap stepper */}
      {totalQuestions > 1 && (
        <nav
          aria-label="Question Navigator"
          className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-secondary/40 p-3"
        >
          <span className="mr-1 hidden font-mono text-xs text-muted-foreground sm:inline">
            Questions:
          </span>
          {runner.questions.map((q, idx) => {
            const isAnswered = isQuestionAnswered(q.questionId);
            const isActive = idx === activeQuestionIndex;
            return (
              <button
                key={q.questionId}
                type="button"
                onClick={() => {
                  setActiveQuestionIndex(idx);
                }}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs transition-colors cursor-pointer",
                  isActive &&
                    "border border-brand bg-brand font-bold text-brand-foreground",
                  !isActive &&
                    isAnswered &&
                    "border border-emerald-500/35 bg-emerald-500/15 font-medium text-emerald-700 dark:text-emerald-300",
                  !isActive &&
                    !isAnswered &&
                    "border border-border bg-background text-muted-foreground hover:border-foreground/35 hover:text-foreground",
                )}
                aria-label={`Question ${idx + 1}${isAnswered ? " (Answered)" : ""}`}
                aria-current={isActive ? "step" : undefined}
              >
                {idx + 1}
              </button>
            );
          })}
          <div className="ml-auto hidden items-center gap-2 text-xs text-muted-foreground md:flex">
            <span className="rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[11px]">
              1-4
            </span>
            <span>Pick</span>
            <span className="rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[11px]">
              ←/→
            </span>
            <span>Nav</span>
            <span className="rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[11px]">
              ↵
            </span>
            <span>Next</span>
          </div>
        </nav>
      )}

      {/* Active single question */}
      <AttemptRunnerActiveQuestion
        runner={runner}
        activeIndex={activeQuestionIndex}
        onNext={() =>
          setActiveQuestionIndex((prev) =>
            Math.min(prev + 1, totalQuestions - 1),
          )
        }
        onPrevious={() =>
          setActiveQuestionIndex((prev) => Math.max(prev - 1, 0))
        }
      />

      {/* Submit Quiz button */}
      <CompleteQuizButton
        runner={runner}
        allAnswered={allAnswered}
        remainingCount={totalQuestions - answeredCount}
        onNavigateToUnanswered={() => {
          const firstUnanswered = runner.questions.findIndex(
            (q) => !isQuestionAnswered(q.questionId),
          );
          if (firstUnanswered !== -1) {
            setActiveQuestionIndex(firstUnanswered);
          }
        }}
      />

      <AttemptAbandonDialog
        open={abandonOpen}
        typedConfirmRequired={false}
        onConfirm={async () => {
          await runner.abandon();
          setAbandonOpen(false);
        }}
        onCancel={() => setAbandonOpen(false)}
        isPending={runner.status === "abandoning"}
      />
    </div>
  );
}

function AttemptRunnerActiveQuestion({
  runner,
  activeIndex,
  onNext,
  onPrevious,
}: {
  runner: ReturnType<typeof useAttemptRunner>;
  activeIndex: number;
  onNext: () => void;
  onPrevious: () => void;
}): React.ReactElement {
  const { questions, drafts, submittedAnswers, updateDraft, selectAnswer } =
    runner;
  const total = questions.length;

  if (runner.totalQuestions === 0 || total === 0) {
    return (
      <p
        className="text-sm text-muted-foreground"
        data-testid="attempt-runner-no-questions"
      >
        This quiz has no questions.
      </p>
    );
  }

  const safeIndex = Math.min(Math.max(activeIndex, 0), total - 1);
  const question = questions[safeIndex]!;
  const isSubmitted = Boolean(submittedAnswers[question.questionId]);
  const draft = drafts[question.questionId] ?? null;

  return (
    <div className="space-y-4">
      <AttemptQuestionCard
        key={question.questionId}
        question={question}
        index={safeIndex + 1}
        total={total}
        value={draft}
        onChange={(selection) => {
          updateDraft(selection);
          void selectAnswer(question, selection);
        }}
        isSubmitted={isSubmitted}
        isPending={false}
        errorMessage={null}
      />

      {total > 1 && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={safeIndex === 0}
            onClick={onPrevious}
            data-testid="attempt-runner-previous"
            className="rounded-full px-5 cursor-pointer"
          >
            Previous
          </Button>

          <span className="text-xs font-mono tabular-nums text-muted-foreground">
            {safeIndex + 1} / {total}
          </span>

          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={safeIndex >= total - 1}
            onClick={onNext}
            data-testid="attempt-runner-next"
            className="rounded-full px-5 cursor-pointer"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
