"use client";

import * as React from "react";
import {
  CheckCircle2,
  Clock,
  ListChecksIcon,
  MinusCircle,
  XCircle,
} from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

import type { AttemptQuestionScoreDto } from "@/features/attempts/types/attempt-result.types";

export interface AttemptBreakdownProps {
  questions: readonly AttemptQuestionScoreDto[];

  total: number;

  className?: string;
}

export type AttemptBreakdownMarker =
  | "correct"
  | "incorrect"
  | "skipped"
  | "pending";

type BreakdownFilter = "all" | AttemptBreakdownMarker;

function extractIsCorrect(raw: unknown): boolean | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "object") {
    if (
      "value" in raw &&
      typeof (raw as { value: unknown }).value === "boolean"
    ) {
      return (raw as { value: boolean }).value;
    }
    if (
      "correct" in raw &&
      typeof (raw as { correct: unknown }).correct === "boolean"
    ) {
      return (raw as { correct: boolean }).correct;
    }
  }
  return null;
}

export function markerForQuestion(
  q: AttemptQuestionScoreDto,
): AttemptBreakdownMarker {
  if (q.selectedOptionId === null) return "skipped";

  const isCorrect = extractIsCorrect(q.isCorrect);
  if (isCorrect === true) return "correct";
  if (isCorrect === false) return "incorrect";
  return "pending";
}

export function AttemptBreakdown(
  props: AttemptBreakdownProps,
): React.ReactElement {
  const { questions, total, className } = props;
  const [filter, setFilter] = React.useState<BreakdownFilter>("all");

  const counts = React.useMemo(() => {
    const result = {
      all: questions.length,
      correct: 0,
      incorrect: 0,
      skipped: 0,
      pending: 0,
    };
    for (const q of questions) {
      result[markerForQuestion(q)] += 1;
    }
    return result;
  }, [questions]);

  const filterOptions = React.useMemo(() => {
    const options: { id: BreakdownFilter; label: string; count: number }[] = [
      { id: "all", label: "All", count: counts.all },
    ];
    if (counts.correct > 0) {
      options.push({ id: "correct", label: "Correct", count: counts.correct });
    }
    if (counts.incorrect > 0) {
      options.push({
        id: "incorrect",
        label: "Incorrect",
        count: counts.incorrect,
      });
    }
    if (counts.skipped > 0) {
      options.push({ id: "skipped", label: "Undone", count: counts.skipped });
    }
    if (counts.pending > 0) {
      options.push({ id: "pending", label: "Pending", count: counts.pending });
    }
    return options;
  }, [counts]);

  const visibleQuestions = React.useMemo(
    () =>
      filter === "all"
        ? questions
        : questions.filter((q) => markerForQuestion(q) === filter),
    [filter, questions],
  );

  if (questions.length === 0) {
    return (
      <section
        className={cn(
          "rounded-xl border border-border bg-card p-6 shadow-xs",
          className,
        )}
        aria-labelledby="attempt-breakdown-heading"
        data-testid="attempt-breakdown-empty"
      >
        <EmptyState
          icon={ListChecksIcon}
          title="No questions yet"
          description="The review projection for this attempt is empty."
          size="sm"
        />
      </section>
    );
  }

  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4",
        className,
      )}
      aria-labelledby="attempt-breakdown-heading"
      data-testid="attempt-breakdown"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h2
            id="attempt-breakdown-heading"
            className="text-base sm:text-lg font-semibold tracking-tight text-foreground"
          >
            Question breakdown
          </h2>
          <span className="text-xs font-mono text-muted-foreground tabular-nums">
            {questions.length}{" "}
            {questions.length === 1 ? "question" : "questions"}
          </span>
        </div>

        {filterOptions.length > 2 ? (
          <div
            role="group"
            aria-label="Filter questions by result"
            className="flex flex-wrap items-center gap-1.5"
          >
            {filterOptions.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(opt.id)}
                  data-testid={`attempt-breakdown-filter-${opt.id}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{opt.label}</span>
                  <span className="font-mono tabular-nums opacity-80">
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <ol className="space-y-3" data-testid="attempt-breakdown-list">
        {visibleQuestions.map((q) => (
          <BreakdownRow key={q.questionId} question={q} total={total} />
        ))}
      </ol>
    </section>
  );
}

function BreakdownRow(props: {
  question: AttemptQuestionScoreDto;
  total: number;
}): React.ReactElement {
  const { question: q, total } = props;
  const marker = markerForQuestion(q);

  const selectedValueClass =
    marker === "correct"
      ? "text-emerald-700 dark:text-emerald-400"
      : marker === "incorrect"
        ? "text-rose-700 dark:text-rose-400"
        : "text-muted-foreground";

  const optionsWithExplanations = [...q.answerOptions]
    .sort((a, b) => a.position - b.position)
    .filter((opt) => Boolean(opt.explanation?.trim()));

  return (
    <li
      className="rounded-xl border border-border/80 bg-background p-4 space-y-3 transition-colors hover:border-border"
      data-testid={`attempt-breakdown-row-${q.questionId}`}
      aria-labelledby={`attempt-breakdown-row-${q.questionId}-prompt`}
    >
      <header className="flex items-start justify-between gap-3">
        <span
          id={`attempt-breakdown-row-${q.questionId}-prompt`}
          className="text-sm font-medium wrap-break-word leading-relaxed text-foreground"
        >
          <span className="inline-block text-xs font-mono font-semibold text-brand bg-brand/10 px-1.5 py-0.5 rounded-md mr-2 tabular-nums">
            {q.position}/{total}
          </span>
          {q.questionText}
        </span>
        <BreakdownMarkerBadge marker={marker} />
      </header>

      <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-lg bg-muted/35 p-3 border border-border/50 text-xs">
        <div className="flex flex-col gap-0.5 min-w-0">
          <dt className="font-medium text-muted-foreground">Your answer</dt>
          <dd
            className={cn(
              "font-sans text-sm font-medium wrap-break-word",
              selectedValueClass,
            )}
            data-testid={`attempt-breakdown-row-${q.questionId}-selected`}
          >
            {formatSelectedOption(q.selectedOptionId, q.answerOptions)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5 min-w-0">
          <dt className="font-medium text-muted-foreground">Correct option</dt>
          <dd
            className="font-sans text-sm font-medium text-emerald-700 dark:text-emerald-400 wrap-break-word"
            data-testid={`attempt-breakdown-row-${q.questionId}-correct`}
          >
            {formatCorrectOptions(q.answerOptions)}
          </dd>
        </div>
      </dl>

      {optionsWithExplanations.length > 0 ? (
        <div
          className="space-y-2"
          data-testid={`attempt-breakdown-row-${q.questionId}-option-explanations`}
        >
          <p className="text-xs font-semibold text-foreground">
            Answer explanations
          </p>
          <ul className="space-y-1.5">
            {optionsWithExplanations.map((opt) => {
              const isSelected = q.selectedOptionId === opt.optionId;
              const toneClass = opt.isCorrect
                ? "border-emerald-500/30 bg-emerald-500/8"
                : isSelected
                  ? "border-rose-500/30 bg-rose-500/8"
                  : "border-border/60 bg-muted/25";

              return (
                <li
                  key={opt.optionId}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-xs space-y-1",
                    toneClass,
                  )}
                  data-testid={`attempt-breakdown-option-explanation-${opt.optionId}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                      {opt.value}
                    </span>
                    {opt.isCorrect ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-2xs font-semibold text-emerald-700 dark:text-emerald-300">
                        Correct
                      </span>
                    ) : null}
                    {isSelected && !opt.isCorrect ? (
                      <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-2xs font-semibold text-rose-700 dark:text-rose-300">
                        Your choice
                      </span>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    {opt.explanation}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {q.explanation ? (
        <div
          className="rounded-lg bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground border border-border/50 leading-relaxed"
          data-testid="attempt-question-feedback"
        >
          <span className="font-semibold text-foreground">Explanation: </span>
          {q.explanation}
        </div>
      ) : null}
    </li>
  );
}

function BreakdownMarkerBadge(props: {
  marker: AttemptBreakdownMarker;
}): React.ReactElement {
  const { marker } = props;
  switch (marker) {
    case "correct":
      return (
        <Badge
          variant="outline"
          className="shrink-0 gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          data-testid="attempt-breakdown-marker-correct"
        >
          <CheckCircle2 className="size-3" aria-hidden="true" />
          Correct
        </Badge>
      );
    case "incorrect":
      return (
        <Badge
          variant="outline"
          className="shrink-0 gap-1 border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          data-testid="attempt-breakdown-marker-incorrect"
        >
          <XCircle className="size-3" aria-hidden="true" />
          Incorrect
        </Badge>
      );
    case "skipped":
      return (
        <Badge
          variant="secondary"
          className="shrink-0 gap-1"
          data-testid="attempt-breakdown-marker-skipped"
        >
          <MinusCircle className="size-3" aria-hidden="true" />
          Undone
        </Badge>
      );
    case "pending":
    default:
      return (
        <Badge
          variant="outline"
          className="shrink-0 gap-1"
          data-testid="attempt-breakdown-marker-pending"
        >
          <Clock className="size-3" aria-hidden="true" />
          Pending
        </Badge>
      );
  }
}

function formatSelectedOption(
  id: string | null,
  options?: readonly { optionId: string; value?: string }[],
): React.ReactNode {
  if (id === null) return "—";
  const matched = options?.find((opt) => opt.optionId === id);
  if (matched?.value) {
    return matched.value;
  }
  return "Selected option";
}

function formatCorrectOptions(
  options: readonly { optionId: string; value?: string; isCorrect: boolean }[],
): React.ReactNode {
  const correct = options.filter((opt) => opt.isCorrect === true);
  if (correct.length === 0) return "—";

  const values = correct.map((opt) => opt.value).filter(Boolean);
  if (values.length > 0) {
    return values.join(", ");
  }
  return "Correct option";
}
