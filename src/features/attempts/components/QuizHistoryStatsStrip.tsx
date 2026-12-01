"use client";

import { CheckCircle2, Clock, Target, Trophy } from "lucide-react";

import { useQuizHistoryStats } from "@/features/attempts/hooks/useQuizHistoryStats";

import { Skeleton } from "@/components/ui/Skeleton";

function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return "0m";
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m`;
  }
  return `${Math.round(totalSeconds)}s`;
}

export function QuizHistoryStatsStrip(): React.ReactElement | null {
  const { stats, isLoading, error } = useQuizHistoryStats();

  if (isLoading) {
    return (
      <section
        aria-label="Quiz history summary"
        aria-busy="true"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        data-testid="quiz-history-stats-loading"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border/70 bg-card p-4 space-y-2"
          >
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-7 w-16" />
          </div>
        ))}
      </section>
    );
  }

  if (error || !stats || stats.totalAttempts === 0) {
    return null;
  }

  const avgScore = Math.round(stats.averageScore * 10) / 10;

  const cards = [
    {
      label: "Total Attempts",
      value: stats.totalAttempts.toLocaleString(),
      icon: Trophy,
    },
    {
      label: "Completed",
      value: stats.completedAttempts.toLocaleString(),
      icon: CheckCircle2,
    },
    {
      label: "Average Score",
      value: `${avgScore}%`,
      icon: Target,
    },
    {
      label: "Time Spent",
      value: formatDuration(stats.totalTimeSpentSeconds),
      icon: Clock,
    },
  ] as const;

  return (
    <section
      aria-label="Quiz history summary"
      className="space-y-3"
      data-testid="quiz-history-stats"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl border border-border/70 bg-card p-4 flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>{label}</span>
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
