"use client";

import * as React from "react";
import { Check, ShieldCheck, Snowflake, Sparkles } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import { Card, CardContent } from "@/components/ui/Card";

import type { DailyChallengeStreakFreezeView } from "../types/dto";

export interface StreakFreezeCardProps {
  streakFreeze: DailyChallengeStreakFreezeView;
  streak: number;
  className?: string;
}

export function StreakFreezeCard({
  streakFreeze,
  streak,
  className,
}: StreakFreezeCardProps): React.ReactElement {
  const {
    count,
    maxCount,
    milestones,
    nextMilestone,
    justEarnedMilestone,
    freezeAppliedForDate,
  } = streakFreeze;

  return (
    <Card
      className={cn(
        "rounded-xl border border-border/70 bg-card shadow-xs",
        className,
      )}
      data-testid="daily-challenge-streak-freeze-card"
    >
      <CardContent className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-400"
              aria-hidden="true"
            >
              <Snowflake className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-foreground">
                  Streak Freezes
                </p>
                <span
                  className="rounded-full bg-sky-500/10 border border-sky-500/25 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-sky-700 dark:text-sky-300"
                  data-testid="streak-freeze-count"
                >
                  {count} / {maxCount}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {count >= maxCount
                  ? "Bank full — auto-protects your streak if you miss a day."
                  : nextMilestone !== null
                    ? `Earn +1 freeze at ${nextMilestone}-day streak. Auto-saves a missed day.`
                    : "All milestones reached for this streak run."}
              </p>
            </div>
          </div>

          {/* 3 / 7 / 14-day earned milestone chips */}
          <div
            className="flex items-center gap-1.5"
            aria-label="Streak freeze milestones"
            data-testid="streak-freeze-milestones"
          >
            {milestones.map((day) => {
              const reached = streak >= day;
              const isNext = nextMilestone === day && !reached;
              return (
                <span
                  key={day}
                  data-testid={`streak-freeze-milestone-${day}`}
                  data-reached={reached}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors",
                    reached
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : isNext
                        ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                        : "border-border bg-muted/40 text-muted-foreground",
                  )}
                >
                  {reached ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : null}
                  {day}d
                </span>
              );
            })}
          </div>
        </div>

        {freezeAppliedForDate ? (
          <div
            className="flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-800 dark:text-sky-200"
            role="status"
            data-testid="streak-freeze-applied-banner"
          >
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400"
              aria-hidden="true"
            />
            <span>
              <strong>Streak saved!</strong> A Streak Freeze automatically
              protected your streak for{" "}
              <span className="font-mono tabular-nums">
                {freezeAppliedForDate}
              </span>
              .
            </span>
          </div>
        ) : null}

        {justEarnedMilestone ? (
          <div
            className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200"
            role="status"
            data-testid="streak-freeze-earned-banner"
          >
            <Sparkles
              className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>
              <strong>+1 Streak Freeze earned!</strong> You reached your{" "}
              <span className="font-mono font-semibold tabular-nums">
                {justEarnedMilestone}-day
              </span>{" "}
              Daily Challenge milestone.
            </span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
