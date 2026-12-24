"use client";

import Link from "next/link";
import * as React from "react";

import { ChevronRightIcon } from "lucide-react";

import { Badge } from "@/components/ui/Badge";

import {
  DifficultyBadge as SharedDifficultyBadge,
  normalizeDifficulty,
} from "@/shared/ui/DifficultyBadge";
import {
  FORMATTED_DATE_PLACEHOLDER,
  formatShortDate,
} from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

import type { AttemptHistoryRow } from "@/features/attempts/types/attempt-history.types";

export interface QuizHistoryRowProps {
  row: AttemptHistoryRow;

  className?: string;
}

function StatusBadge(props: {
  status: AttemptHistoryRow["status"];
}): React.ReactElement {
  const { status } = props;
  switch (status) {
    case "completed":
      return (
        <Badge
          variant="outline"
          className="border-2 border-border bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-bold"
          data-testid="quiz-history-row-status"
        >
          Completed
        </Badge>
      );
    case "abandoned":
      return (
        <Badge
          variant="outline"
          className="border-2 border-border bg-muted text-muted-foreground font-bold"
          data-testid="quiz-history-row-status"
        >
          Abandoned
        </Badge>
      );
    case "started":
    default:
      return (
        <Badge
          variant="outline"
          className="border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground font-bold"
          data-testid="quiz-history-row-status"
        >
          In progress
        </Badge>
      );
  }
}

function DifficultyBadge(props: {
  difficulty: string | null | undefined;
}): React.ReactElement | null {
  const normalized = normalizeDifficulty(props.difficulty);
  if (!normalized) return null;
  return <SharedDifficultyBadge difficulty={normalized} />;
}

function getScoreToneClass(score: number): string {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 50) return "text-foreground";
  return "text-amber-600 dark:text-amber-400";
}

function formatDateLabel(iso: string | null | undefined): string | null {
  const formatted = formatShortDate(iso);
  return formatted === FORMATTED_DATE_PLACEHOLDER ? null : formatted;
}

function formatAttemptTimestamp(row: AttemptHistoryRow): string {
  if (row.status === "completed") {
    const finished = formatDateLabel(row.finishedAt);
    if (finished) return `Completed ${finished}`;
    const started = formatDateLabel(row.startedAt);
    return started ? `Started ${started}` : "";
  }

  if (row.status === "abandoned") {
    const timestamp = formatDateLabel(row.finishedAt ?? row.startedAt);
    return timestamp ? `Abandoned ${timestamp}` : "";
  }

  const started = formatDateLabel(row.startedAt);
  return started ? `Started ${started}` : "";
}

export function QuizHistoryRow(
  props: QuizHistoryRowProps,
): React.ReactElement | null {
  const { row, className } = props;

  if (!row.attemptId) return null;

  const detailHref = `/quiz-history/${encodeURIComponent(row.attemptId)}`;

  const hasScore =
    typeof row.scorePercent === "number" && !Number.isNaN(row.scorePercent);
  const roundedScore = hasScore ? Math.round(row.scorePercent!) : null;
  const timestampText = formatAttemptTimestamp(row);
  const hasCorrectCount =
    typeof row.correctCount === "number" && row.correctCount >= 0;

  return (
    <li
      className={cn(
        "group relative flex items-center justify-between gap-4 px-4 sm:px-5 py-4 transition-colors hover:bg-accent/35 focus-within:bg-accent/35",
        className,
      )}
      data-testid="quiz-history-row"
    >
      {/* Left column: title + badges + metadata */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Link
            href={detailHref}
            className={cn(
              "min-w-0 max-w-full truncate text-base font-bold text-foreground transition-colors group-hover:text-brand",
              "focus-visible:outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring",
            )}
            data-testid="quiz-history-row-title-link"
          >
            {row.quizTitle}
          </Link>
          <StatusBadge status={row.status} />
          <DifficultyBadge difficulty={row.difficulty} />
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
          {timestampText ? (
            <p data-testid="quiz-history-row-finished-at">{timestampText}</p>
          ) : (
            <p data-testid="quiz-history-row-finished-at" />
          )}
          {hasCorrectCount ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-medium tabular-nums">
                {row.correctCount} correct
              </span>
            </>
          ) : null}
        </div>
      </div>

      {/* Right column: score + XP + chevron */}
      <div className="flex items-center gap-3.5 shrink-0">
        <div className="flex flex-col items-end gap-1">
          {roundedScore !== null ? (
            <span
              className={cn(
                "font-mono text-lg sm:text-xl font-extrabold tabular-nums leading-tight",
                getScoreToneClass(roundedScore),
              )}
              data-testid="quiz-history-row-score"
            >
              {roundedScore}%
            </span>
          ) : (
            <span
              className="font-mono text-lg sm:text-xl font-bold tabular-nums leading-tight text-muted-foreground"
              data-testid="quiz-history-row-score"
            >
              —
            </span>
          )}
          {row.xpEarned > 0 ? (
            <span
              className="rounded-full border-2 border-border bg-brutal-yellow-soft px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-foreground"
              data-testid="quiz-history-row-xp"
            >
              +{row.xpEarned} XP
            </span>
          ) : null}
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-border bg-background text-foreground transition-colors group-hover:bg-brutal-yellow group-hover:text-sidebar-accent-foreground">
          <ChevronRightIcon
            className="h-4 w-4 stroke-[2.25]"
            aria-hidden="true"
          />
        </span>
      </div>
    </li>
  );
}
