"use client";

import { Calendar } from "lucide-react";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { useMyRankingHistory } from "@/features/leaderboard/hooks/useMyRankInsights";
import { getRankColor } from "@/features/leaderboard/lib/leaderboard-presentation";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/loading-states/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";

import { formatShortDate } from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

import { ConsistencyNotice } from "./ConsistencyNotice";

import type { LeaderboardPeriod } from "@/features/leaderboard/services/leaderboard.service";

export interface RankingHistoryCardProps {
  period: LeaderboardPeriod;
  className?: string;
}

export function RankingHistorySkeleton({
  rows = 5,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      data-testid="ranking-history-skeleton"
      className={cn(
        "rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-xs",
        className,
      )}
    >
      <Skeleton className="h-4 w-32" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </div>
  );
}

export function RankingHistoryCard({
  period,
  className,
}: RankingHistoryCardProps) {
  const { isAuthenticated } = useAuthState();
  const { history, isLoading, error, retry, isStale } = useMyRankingHistory(
    period,
    isAuthenticated,
  );

  if (!isAuthenticated) return null;

  if (isLoading && history.length === 0) {
    return <RankingHistorySkeleton className={className} />;
  }

  if (error && history.length === 0) {
    return (
      <ErrorState
        variant={error.status === 0 ? "network" : "server"}
        onRetry={() => void retry()}
        className={className}
        title="Could not load ranking history"
        message={error.detail || error.message || undefined}
      />
    );
  }

  if (history.length === 0) {
    return (
      <EmptyState
        icon={Calendar}
        title="No ranking history yet"
        description="Your daily rank snapshots will appear here once you have completed more quizzes."
        size="sm"
        className={className}
        data-testid="ranking-empty-history"
      />
    );
  }

  return (
    <section
      data-testid="ranking-history"
      aria-busy={isStale}
      aria-label="Ranking history"
      className={cn(
        "rounded-2xl border-2 border-border bg-card p-5 brutal-shadow-sm",
        className,
      )}
    >
      <header className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-extrabold text-foreground">
          Ranking history
        </h2>
        <ConsistencyNotice isStale={Boolean(isStale)} />
      </header>
      <ol
        className="divide-y divide-border/70 list-none"
        aria-label="Daily rank snapshots"
      >
        {history.map((entry) => (
          <li
            key={entry.date}
            className="flex items-center justify-between gap-3 py-2 text-sm"
          >
            <span className="font-mono tabular-nums text-muted-foreground">
              {formatShortDate(entry.date)}
            </span>
            <span
              className={cn(
                "font-mono font-semibold tabular-nums",
                getRankColor(entry.rank),
              )}
            >
              #{entry.rank.toLocaleString()}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
