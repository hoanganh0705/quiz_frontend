"use client";

import { Calendar, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";

import { DifficultyBadge } from "@/shared/ui/DifficultyBadge";
import { cn } from "@/shared/utils/merge-class-names";

import type { DailyChallengeHistoryItemWithId } from "../hooks";

export interface DailyChallengeHistoryListProps {
  items: readonly DailyChallengeHistoryItemWithId[];
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore?: () => void;
  className?: string;
}

export function DailyChallengeHistoryList({
  items,
  hasMore,
  isLoadingMore,
  onLoadMore,
  className,
}: DailyChallengeHistoryListProps) {
  if (items.length === 0) {
    return (
      <Card
        data-testid="daily-challenge-history-empty-state"
        role="region"
        aria-labelledby="daily-challenge-history-empty-title"
        className={cn(
          "rounded-xl border border-border/70 bg-card text-foreground shadow-xs py-6",
          className,
        )}
      >
        <CardContent className="flex items-center justify-center min-h-24 p-6 gap-3 text-muted-foreground">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/60 border border-border/60 text-muted-foreground">
            <Calendar className="h-5 w-5" aria-hidden="true" />
          </div>
          <p
            id="daily-challenge-history-empty-title"
            className="text-sm font-medium text-foreground-secondary"
          >
            No past challenges yet. Take today&apos;s challenge to start your
            streak.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      role="region"
      aria-labelledby="daily-challenge-history-title"
      data-testid="daily-challenge-history-list"
      className={cn(
        "rounded-2xl border-2 border-border bg-card text-foreground brutal-shadow-sm py-6",
        className,
      )}
    >
      <CardHeader>
        <div className="flex items-center justify-between">
          <h2 id="daily-challenge-history-title" className="text-xl font-bold">
            Challenge History
          </h2>
          {hasMore && onLoadMore ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onLoadMore}
              disabled={isLoadingMore}
              aria-label={
                isLoadingMore
                  ? "Loading more challenge history"
                  : "Load more past challenges"
              }
              className="flex items-center gap-1.5 h-9 px-3 rounded-md border border-border/80 bg-background text-foreground-secondary hover:text-foreground hover:bg-muted/50 transition-colors shadow-2xs"
            >
              <span className="text-xs font-medium">
                {isLoadingMore ? "Loading…" : "Load more"}
              </span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {items.map((challenge) => (
            <div
              key={challenge.id}
              data-testid="daily-challenge-history-item"
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border-2 border-border bg-card hover:bg-accent/35 transition-colors brutal-shadow-xs"
            >
              <div className="flex-1 min-w-0">
                <div className="text-base font-semibold tracking-tight text-foreground mb-1 truncate">
                  <span data-testid="daily-challenge-history-item-title">
                    {challenge.quizTitle}
                  </span>
                </div>
                <div className="text-muted-foreground text-xs mb-2.5 font-mono tabular-nums">
                  <time dateTime={challenge.date}>{challenge.date}</time>
                </div>
                <div className="flex items-center gap-2">
                  <span data-testid="daily-challenge-history-item-category">
                    <DifficultyBadge difficulty={challenge.difficulty} />
                  </span>
                  {challenge.isTopTen && (
                    <Badge
                      variant="default"
                      className="bg-brutal-yellow text-sidebar-accent-foreground border-border py-0.5 px-2.5 rounded-full text-xs font-semibold"
                      data-testid="daily-challenge-history-item-top-ten"
                    >
                      Top 10
                    </Badge>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-base font-extrabold font-mono tabular-nums text-foreground mb-1">
                  {challenge.score}%
                </div>
                {challenge.rank > 0 ? (
                  <div className="text-muted-foreground text-xs font-mono tabular-nums">
                    Rank #{challenge.rank}
                  </div>
                ) : (
                  <div className="text-muted-foreground text-xs font-medium">
                    Completed
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
