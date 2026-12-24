import { memo } from "react";

import { Target, TrendingUp, Trophy, Zap } from "lucide-react";

import { useMyAnalytics, useMyRanking } from "@/features/users/hooks";

import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

export interface QuickStatsSidebarProps {
  className?: string;
}

function formatXP(xp: number): string {
  if (xp >= 1000) {
    return `${(xp / 1000).toFixed(1)}k`;
  }
  return xp.toLocaleString();
}

function formatRank(rank: number | null | undefined): string {
  if (rank === null || rank === undefined) return "—";
  return `#${rank}`;
}

function QuickStatsSidebarSkeleton() {
  return (
    <Card className="py-0">
      <CardContent className="p-5 space-y-3">
        <Skeleton className="h-6 w-28" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="flex justify-between items-center rounded-xl border-2 border-border/20 p-3"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-12" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export const QuickStatsSidebar = memo(function QuickStatsSidebar({
  className,
}: QuickStatsSidebarProps) {
  const { analytics, isLoading: analyticsLoading } = useMyAnalytics();
  const { ranking, isLoading: rankingLoading } = useMyRanking();

  const isLoading = analyticsLoading || rankingLoading;

  if (isLoading) {
    return <QuickStatsSidebarSkeleton />;
  }

  return (
    <Card className={`py-0 overflow-hidden ${className ?? ""}`}>
      <CardContent className="p-5">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground mb-4">
          Quick Stats
        </h2>

        <div className="space-y-2.5">
          {/* Total XP */}
          <div className="flex justify-between items-center rounded-xl border-2 border-border bg-brutal-yellow-soft px-3.5 py-2.5">
            <span className="text-sm font-bold text-foreground flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              Total XP
            </span>
            <span className="text-base font-extrabold font-mono tabular-nums text-foreground">
              {formatXP(analytics?.xpTotal ?? 0)}
            </span>
          </div>

          {/* Global Rank */}
          <div className="flex justify-between items-center rounded-xl border-2 border-border bg-accent px-3.5 py-2.5">
            <span className="text-sm font-bold text-foreground flex items-center gap-2">
              <Trophy className="w-4 h-4 text-brand" aria-hidden="true" />
              Global Rank
            </span>
            <span className="text-base font-extrabold font-mono tabular-nums text-foreground">
              {formatRank(ranking?.globalRank)}
            </span>
          </div>

          {/* Average Score */}
          <div className="flex justify-between items-center rounded-xl border-2 border-border bg-background px-3.5 py-2.5">
            <span className="text-sm font-bold text-foreground flex items-center gap-2">
              <Target className="w-4 h-4 text-success" aria-hidden="true" />
              Avg Score
            </span>
            <span className="text-base font-extrabold font-mono tabular-nums text-foreground">
              {(analytics?.averageScore ?? 0).toFixed(1)}%
            </span>
          </div>

          {/* Current Streak */}
          {analytics?.currentStreak !== undefined &&
            analytics.currentStreak > 0 && (
              <div className="flex justify-between items-center rounded-xl border-2 border-border bg-background px-3.5 py-2.5">
                <span className="text-sm font-bold text-foreground flex items-center gap-2">
                  <TrendingUp
                    className="w-4 h-4 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  Streak
                </span>
                <span className="text-base font-extrabold font-mono tabular-nums text-foreground">
                  {analytics.currentStreak} days
                </span>
              </div>
            )}
        </div>
      </CardContent>
    </Card>
  );
});
