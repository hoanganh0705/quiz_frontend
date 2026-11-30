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
        "rounded-xl border border-border bg-card p-4 sm:p-6 space-y-3 shadow-xs",
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-foreground">
            Your ranking
          </h2>
          <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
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
          "grid grid-cols-2 gap-4",
          period !== "all_time" ? "sm:grid-cols-3" : "sm:grid-cols-2",
        )}
      >
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {period === "all_time"
              ? "Global rank"
              : `${PERIOD_LABEL[period]} rank`}
          </p>
          <p
            className={cn(
              "mt-1 font-mono text-2xl font-bold tabular-nums",
              periodRank !== null
                ? getRankColor(periodRank)
                : "text-muted-foreground",
            )}
          >
            {periodRank !== null ? `#${periodRank.toLocaleString()}` : "—"}
          </p>
        </div>

        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {period === "all_time"
              ? "Total XP"
              : `${PERIOD_LABEL[period]} XP`}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
            {periodXp.toLocaleString()}
          </p>
        </div>

        {period !== "all_time" ? (
          <div className="col-span-2 sm:col-span-1 border-t border-border/60 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              All-time standing
            </p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
              {allTimeRank !== null ? `#${allTimeRank.toLocaleString()}` : "—"}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                · {allTimeXp.toLocaleString()} XP
              </span>
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
