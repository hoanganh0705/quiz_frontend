"use client";

import { useState } from "react";

import { CheckCircle2, Clock, Crown, Target, Trophy } from "lucide-react";

import { useQuizHistoryStats } from "@/features/attempts/hooks/useQuizHistoryStats";
import { VipUpgradeDialog } from "@/features/vip";

import { Button } from "@/components/ui/Button";
import { MetricCard } from "@/components/ui/MetricCard";
import { Skeleton } from "@/components/ui/Skeleton";

import { formatDurationSeconds } from "@/shared/utils/format-duration";

import type { MetricCardProps } from "@/components/ui/MetricCard";

function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return "0m";
  }
  return formatDurationSeconds(totalSeconds);
}

export function QuizHistoryStatsStrip(): React.ReactElement | null {
  const { stats, isLoading, error } = useQuizHistoryStats();
  const [vipDialogOpen, setVipDialogOpen] = useState(false);

  if (isLoading) {
    return (
      <section
        aria-label="Quiz history summary"
        aria-busy="true"
        className="grid grid-cols-2 gap-3.5 sm:grid-cols-4"
        data-testid="quiz-history-stats-loading"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border-2 border-border bg-card p-4 sm:p-5 brutal-shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="size-9 rounded-xl" />
            </div>
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </section>
    );
  }

  if (error || !stats || stats.totalAttempts === 0) {
    return null;
  }

  const avgScore = Math.round(stats.averageScore * 10) / 10;

  const cards: ReadonlyArray<
    Pick<MetricCardProps, "label" | "value" | "icon" | "tone">
  > = [
    {
      label: "Total Attempts",
      value: stats.totalAttempts.toLocaleString(),
      icon: Trophy,
      tone: "yellow",
    },
    {
      label: "Completed",
      value: stats.completedAttempts.toLocaleString(),
      icon: CheckCircle2,
      tone: "emerald",
    },
    {
      label: "Average Score",
      value: `${avgScore}%`,
      icon: Target,
      tone: "accent",
    },
    {
      label: "Time Spent",
      value: formatDuration(stats.totalTimeSpentSeconds),
      icon: Clock,
      tone: "default",
    },
  ];

  const statsWithWindow = stats as typeof stats & {
    historyWindowDays?: number | null;
    hasOlderHistory?: boolean;
  };
  const showHistoryUpgradeBanner =
    Boolean(statsWithWindow.hasOlderHistory) &&
    statsWithWindow.historyWindowDays !== null &&
    statsWithWindow.historyWindowDays !== undefined;

  return (
    <section
      aria-label="Quiz history summary"
      className="space-y-4"
      data-testid="quiz-history-stats"
    >
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {cards.map((card) => (
          <MetricCard key={card.label} {...card} className="sm:p-5" />
        ))}
      </div>

      {showHistoryUpgradeBanner ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border bg-brutal-yellow-soft px-4 py-3.5 brutal-shadow-xs"
          data-testid="quiz-history-vip-banner"
        >
          <p className="text-xs sm:text-sm font-medium text-foreground">
            Showing your last{" "}
            <span className="font-mono font-bold tabular-nums text-foreground">
              {statsWithWindow.historyWindowDays}
            </span>{" "}
            days of quiz history and accuracy trends.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-full bg-brutal-yellow text-sidebar-accent-foreground hover:bg-brutal-yellow/90"
            onClick={() => setVipDialogOpen(true)}
          >
            <Crown
              className="h-3.5 w-3.5 mr-1.5 stroke-[2.25]"
              aria-hidden="true"
            />
            Unlock Full History
          </Button>
          <VipUpgradeDialog
            open={vipDialogOpen}
            onOpenChange={setVipDialogOpen}
            trigger="attempt-history"
          />
        </div>
      ) : null}
    </section>
  );
}
