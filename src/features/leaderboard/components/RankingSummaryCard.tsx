"use client";

import { BarChart3 } from "lucide-react";

import {
  getAllTimePosition,
  getPositionForPeriod,
  useMyRanking,
} from "@/features/leaderboard/hooks/useMyRanking";
import { getRankColor } from "@/features/leaderboard/lib/leaderboard-presentation";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/loading-states/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";

import { cn } from "@/shared/utils/merge-class-names";

import { ConsistencyNotice } from "./ConsistencyNotice";

import type { LeaderboardPeriod } from "@/features/leaderboard/services/leaderboard.service";

export interface RankingSummaryCardProps {
  period: LeaderboardPeriod;
  className?: string;
}

const PERIOD_LABEL: Readonly<Record<LeaderboardPeriod, string>> = {
  weekly: "Weekly",
  monthly: "Monthly",
  all_time: "All-time",
};

export function RankingSummarySkeleton({ className }: { className?: string }) {
  return (
    <div
      data-testid="ranking-summary-skeleton"
      className={cn(
        "rounded-xl border border-border bg-card p-4 sm:p-6 space-y-3 shadow-xs",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-7 w-24" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-7 w-28" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-7 w-24" />
        </div>
      </div>
    </div>
  );
}

export function RankingSummaryCard({
  period,
  className,
}: RankingSummaryCardProps) {
  const {
    data: myRanking,
    isAuthenticated,
    isLoading,
    error,
    retry,
    isStale = false,
    lastValidatedAt = null,
  } = useMyRanking();

  if (!isAuthenticated) return null;

  if (isLoading && !myRanking) {
    return <RankingSummarySkeleton className={className} />;
  }

  if (error && !myRanking) {
    return (
      <ErrorState
        variant={error.status === 0 ? "network" : "server"}
        onRetry={() => void retry()}
        className={className}
        title="Could not load your ranking"
        message={error.detail || error.message || undefined}
      />
    );
  }

  const activePos = getPositionForPeriod(myRanking, period);
  const allTimePos = getAllTimePosition(myRanking);

  if (!myRanking) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No rankings yet"
        description="Complete a few quizzes to see where you rank against other players."
        size="sm"
        className={className}
        data-testid="ranking-empty-summary"
      />
    );
  }

  const periodRank = activePos?.rank ?? null;
  const periodXp = activePos?.xp ?? 0;
  const allTimeRank = allTimePos?.rank ?? null;
  const allTimeXp = allTimePos?.xp ?? 0;

  return (
    <section
      data-testid="ranking-summary-card"
      aria-label="Your ranking summary"
      className={cn(
        "rounded-2xl border-2 border-border bg-card bg-editorial-grid p-5 sm:p-6 space-y-4 brutal-shadow-md",
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-xl font-extrabold text-foreground">
            Your ranking
          </h2>
          <span className="rounded-full border-2 border-border bg-brutal-yellow px-3 py-0.5 text-xs font-extrabold text-sidebar-accent-foreground">
            {PERIOD_LABEL[period]}
          </span>
        </div>
        <ConsistencyNotice
          isStale={isStale}
          lastValidatedAt={lastValidatedAt}
        />
      </header>

      <div
        className={cn(
          "grid grid-cols-2 gap-3.5",
          period !== "all_time" ? "sm:grid-cols-3" : "sm:grid-cols-2",
        )}
      >
        <div className="rounded-xl border-2 border-border bg-card p-3.5 brutal-shadow-xs">
          <p className="text-xs font-bold text-muted-foreground">
            {period === "all_time"
              ? "Global rank"
              : `${PERIOD_LABEL[period]} rank`}
          </p>
          <p
            className={cn(
              "mt-1 font-mono text-2xl font-extrabold tabular-nums",
              periodRank !== null
                ? getRankColor(periodRank)
                : "text-muted-foreground",
            )}
          >
            {periodRank !== null ? `#${periodRank.toLocaleString()}` : "—"}
          </p>
        </div>

        <div className="rounded-xl border-2 border-border bg-card p-3.5 brutal-shadow-xs">
          <p className="text-xs font-bold text-muted-foreground">
            {period === "all_time"
              ? "Total XP"
              : `${PERIOD_LABEL[period]} XP`}
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-foreground">
            {periodXp.toLocaleString()}
          </p>
        </div>

        {period !== "all_time" ? (
          <div className="col-span-2 sm:col-span-1 rounded-xl border-2 border-border bg-accent p-3.5 brutal-shadow-xs">
            <p className="text-xs font-bold text-muted-foreground">
              All-time standing
            </p>
            <p className="mt-1 font-mono text-xl font-extrabold tabular-nums text-foreground">
              {allTimeRank !== null ? `#${allTimeRank.toLocaleString()}` : "—"}{" "}
              <span className="text-sm font-semibold text-muted-foreground">
                · {allTimeXp.toLocaleString()} XP
              </span>
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
