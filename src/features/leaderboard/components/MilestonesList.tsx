"use client";

import { Award, Trophy } from "lucide-react";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { useMyRankingMilestones } from "@/features/leaderboard/hooks/useMyRankInsights";
import {
  FEATURED_MILESTONES,
  humanizeMilestone,
} from "@/features/leaderboard/lib/leaderboard-presentation";

import { ErrorState } from "@/components/ui/loading-states/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";

import { formatShortDate } from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

export interface MilestonesListProps {
  className?: string;
}

export function MilestonesListSkeleton({
  rows = 3,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      data-testid="milestones-list-skeleton"
      className={cn("space-y-2", className)}
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
        >
          <Skeleton className="h-8 w-8 rounded-full shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MilestonesList({ className }: MilestonesListProps) {
  const { isAuthenticated } = useAuthState();
  const { milestones, isLoading, error, retry, isStale } =
    useMyRankingMilestones(isAuthenticated);

  if (!isAuthenticated) return null;

  if (isLoading && milestones.length === 0) {
    return <MilestonesListSkeleton className={className} />;
  }

  if (error && milestones.length === 0) {
    return (
      <ErrorState
        variant={error.status === 0 ? "network" : "server"}
        onRetry={() => void retry()}
        className={className}
        title="Could not load milestones"
        message={error.detail || error.message || undefined}
      />
    );
  }

  if (milestones.length === 0) {
    return (
      <section
        data-testid="milestones-empty"
        aria-label="No milestones yet"
        className={cn(
          "rounded-2xl border-2 border-border bg-card p-5 brutal-shadow-sm",
          className,
        )}
      >
        <h2 className="font-display text-lg font-extrabold text-foreground mb-1.5">
          Milestones
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground text-pretty">
          No milestones yet. Reach the top 100 on the global leaderboard to
          unlock your first milestone.
        </p>
      </section>
    );
  }

  return (
    <section
      data-testid="milestones-list"
      aria-busy={isStale}
      aria-label="Ranking milestones"
      className={cn(
        "rounded-2xl border-2 border-border bg-card p-5 space-y-3 brutal-shadow-sm",
        className,
      )}
    >
      <h2 className="font-display text-lg font-extrabold text-foreground">Milestones</h2>
      <ul className="space-y-2.5 list-none">
        {milestones.map((m) => {
          const isFeatured = FEATURED_MILESTONES.has(m.milestone);
          return (
            <li
              key={m.milestone}
              className="flex items-center gap-3 rounded-xl border-2 border-border bg-background p-3 brutal-shadow-xs"
            >
              {isFeatured ? (
                <Trophy
                  aria-hidden="true"
                  className="h-6 w-6 shrink-0 text-amber-500"
                />
              ) : (
                <Award
                  aria-hidden="true"
                  className="h-6 w-6 shrink-0 text-muted-foreground"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {humanizeMilestone(m.milestone)}
                </p>
                {m.achievedAt ? (
                  <p className="text-xs text-muted-foreground">
                    Achieved {formatShortDate(m.achievedAt)}
                  </p>
                ) : null}
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums text-muted-foreground shrink-0">
                #{m.rank.toLocaleString()}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
