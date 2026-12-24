import { memo, useCallback, useMemo } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CardContent } from "@/components/ui/Card";
import { CardHeader } from "@/components/ui/Card";
import { CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  BookOpen,
  CheckCircle,
  Clock,
  Inbox,
  ChevronRight,
} from "lucide-react";

import { useMyAttemptsWithFilters } from "@/features/attempts";
import { DEFAULT_ATTEMPT_HISTORY_FILTERS } from "@/features/attempts/types/attempt-history.types";

import { formatShortDate } from "@/shared/utils/date-utils";

const SKELETON_COUNT = 8;

function AttemptSkeleton() {
  return (
    <div className="flex items-center justify-between px-6 py-3.5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="text-right space-y-2">
        <Skeleton className="h-5 w-12 ml-auto" />
        <Skeleton className="h-3 w-16 ml-auto" />
      </div>
    </div>
  );
}

function formatDate(isoString: string): string {
  return formatShortDate(isoString);
}

function getStatusDisplay(status: string): {
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  label: string;
} {
  switch (status) {
    case "completed":
      return { icon: CheckCircle, color: "text-success", label: "Completed" };
    case "abandoned":
      return { icon: Clock, color: "text-amber-500", label: "Abandoned" };
    default:
      return {
        icon: Clock,
        color: "text-muted-foreground",
        label: "In Progress",
      };
  }
}

export const QuizzesTab = memo(function QuizzesTab() {
  const filters = useMemo(
    () => ({ ...DEFAULT_ATTEMPT_HISTORY_FILTERS, limit: 20 }),
    [],
  );

  const {
    items: attempts,
    isLoading,
    hasMore,
    loadMore,
  } = useMyAttemptsWithFilters({ filters });

  const handleLoadMore = useCallback(() => {
    loadMore();
  }, [loadMore]);

  if (isLoading && attempts.length === 0) {
    return (
      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quiz Attempts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/60">
              {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                <AttemptSkeleton key={i} />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (attempts.length === 0) {
    return (
      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quiz Attempts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Inbox
                className="w-12 h-12 text-muted-foreground mb-4"
                aria-hidden="true"
              />
              <p className="text-sm text-muted-foreground mb-4">
                You haven&apos;t started an attempt yet.
              </p>
              <Button variant="outline" size="sm" asChild>
                <Link href="/quizzes">
                  Browse Quizzes
                  <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Stats summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-2.5 rounded-lg bg-brand/10 shrink-0">
                <BookOpen className="w-5 h-5 text-brand" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-xl font-bold tabular-nums text-foreground">
                  {attempts.length}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  Total Attempts
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-2.5 rounded-lg bg-emerald-500/10 shrink-0">
                <CheckCircle
                  className="w-5 h-5 text-success"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-xl font-bold tabular-nums text-foreground">
                  {attempts.filter((a) => a.status === "completed").length}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  Completed
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Attempts list */}
      <Card className="rounded-xl overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base">Recent Attempts</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/60">
            {attempts.map((attempt) => {
              const statusDisplay = getStatusDisplay(attempt.status);
              const StatusIcon = statusDisplay.icon;

              return (
                <div
                  key={attempt.attemptId}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-full shrink-0 ${statusDisplay.color} bg-muted/50`}
                    >
                      <StatusIcon
                        className={`w-5 h-5 ${statusDisplay.color}`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {attempt.quizTitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{formatDate(attempt.startedAt)}</span>
                        <span>•</span>
                        <span>{attempt.difficulty}</span>
                        {attempt.xpEarned > 0 && (
                          <>
                            <span>•</span>
                            <span className="font-mono tabular-nums">
                              +{attempt.xpEarned} XP
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {attempt.status === "completed" &&
                    attempt.scorePercent !== null ? (
                      <p
                        className={`font-mono text-lg font-bold tabular-nums ${
                          (attempt.scorePercent ?? 0) >= 80
                            ? "text-success"
                            : (attempt.scorePercent ?? 0) >= 60
                              ? "text-amber-500"
                              : "text-destructive"
                        }`}
                      >
                        {attempt.scorePercent?.toFixed(0)}%
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {statusDisplay.label}
                      </p>
                    )}
                    {attempt.status === "completed" && (
                      <p className="text-xs text-muted-foreground font-mono tabular-nums">
                        {attempt.correctCount ?? 0} correct
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="flex justify-center border-t border-border/60 py-4">
              <Button variant="outline" size="sm" onClick={handleLoadMore}>
                Load More
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
});
