"use client";

import * as React from "react";
import { CheckCircle2, Sparkles, Trophy, Zap } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import { Badge } from "@/components/ui/Badge";

import type { AttemptScoreSummaryDto } from "@/features/attempts/types/attempt-result.types";

export interface AttemptScoreHeroProps {
  summary: AttemptScoreSummaryDto | null;
  className?: string;
}

const FINISHED_AT_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function AttemptScoreHero(
  props: AttemptScoreHeroProps,
): React.ReactElement | null {
  const { summary, className } = props;

  if (summary === null) return null;

  const { correctCount, totalQuestions, scorePercent, finishedAt, xpEarned } =
    summary;
  const hasScore = scorePercent !== null && correctCount !== null;
  const roundedPercent =
    hasScore && scorePercent !== null ? Math.round(scorePercent) : null;
  const isPassing = roundedPercent !== null && roundedPercent >= 60;
  const isZero = roundedPercent !== null && roundedPercent === 0;

  const toneIconClass = isPassing
    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400"
    : isZero
      ? "bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400"
      : "bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400";

  const toneBadgeClass = isPassing
    ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
    : !hasScore
      ? "border-border bg-muted text-muted-foreground"
      : isZero
        ? "border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300"
        : "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300";

  const toneBarClass = isPassing
    ? "bg-emerald-500"
    : isZero
      ? "bg-rose-500"
      : "bg-amber-500";

  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-card p-5 sm:p-6 text-card-foreground shadow-xs space-y-5",
        className,
      )}
      aria-labelledby="attempt-score-hero-heading"
      data-testid="attempt-score-hero"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "flex size-9 items-center justify-center rounded-lg border shrink-0",
              toneIconClass,
            )}
          >
            {isPassing ? (
              <Trophy className="size-4" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-4" aria-hidden="true" />
            )}
          </div>
          <h2
            id="attempt-score-hero-heading"
            className="text-base sm:text-lg font-semibold tracking-tight text-foreground"
          >
            Your score
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {typeof xpEarned === "number" && xpEarned > 0 ? (
            <div
              className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 text-xs font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400"
              data-testid="attempt-score-hero-xp"
            >
              <Zap
                className="size-3 fill-amber-500/30 text-amber-500"
                aria-hidden="true"
              />
              <span>+{xpEarned.toLocaleString()} XP</span>
            </div>
          ) : null}
          <span
            className="text-xs font-mono tabular-nums text-muted-foreground"
            data-testid="attempt-score-hero-finished-at"
          >
            {formatFinishedAt(finishedAt)}
          </span>
        </div>
      </header>

      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-2.5">
            <span
              className="text-4xl sm:text-5xl font-bold font-mono tabular-nums tracking-tight text-foreground"
              data-testid="attempt-score-hero-correct"
            >
              {hasScore ? `${correctCount}/${totalQuestions}` : "—"}
            </span>
            <span className="text-sm font-medium text-muted-foreground">
              correct answers
            </span>
          </div>

          <Badge
            variant="outline"
            className={cn(
              "text-base sm:text-lg font-mono font-bold tabular-nums px-3.5 py-1 rounded-full",
              toneBadgeClass,
            )}
            data-testid="attempt-score-hero-percent"
          >
            {roundedPercent !== null ? `${roundedPercent}%` : "Pending"}
          </Badge>
        </div>

        {roundedPercent !== null ? (
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={roundedPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Score percentage"
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-300",
                toneBarClass,
              )}
              style={{ width: `${Math.max(0, Math.min(100, roundedPercent))}%` }}
            />
          </div>
        ) : null}
      </div>

      {isPassing ? (
        <div
          className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300"
          data-testid="attempt-score-hero-celebration"
        >
          <Sparkles
            className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span className="font-medium">
            Quiz passed — solid performance on this challenge.
          </span>
        </div>
      ) : null}
    </section>
  );
}

function formatFinishedAt(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return FINISHED_AT_FORMATTER.format(date);
  } catch {
    return "";
  }
}
