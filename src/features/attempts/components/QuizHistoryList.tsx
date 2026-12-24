"use client";

import * as React from "react";

import {
  AlertCircleIcon,
  ClipboardListIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SearchXIcon,
} from "lucide-react";

import { useMyAttemptsWithFilters } from "@/features/attempts/hooks/useMyAttemptsWithFilters";
import { DEFAULT_ATTEMPT_HISTORY_FILTERS } from "@/features/attempts/types/attempt-history.types";

import { Button } from "@/components/ui/Button";
import { LoadMoreButton } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

import { cn } from "@/shared/utils/merge-class-names";

import { QuizHistoryRow } from "./QuizHistoryRow";

import type { AttemptHistoryFilters } from "@/features/attempts/types/attempt-history.types";

export interface QuizHistoryListProps {
  filters: AttemptHistoryFilters;

  onResetFilters?: () => void;

  className?: string;
}

export function QuizHistoryList(
  props: QuizHistoryListProps,
): React.ReactElement {
  const { filters, onResetFilters, className } = props;

  const { items, isLoading, isLoadingMore, hasMore, loadMore, refresh, error } =
    useMyAttemptsWithFilters({ filters });

  const hasActiveFilters =
    filters.status !== DEFAULT_ATTEMPT_HISTORY_FILTERS.status ||
    filters.dateRange !== DEFAULT_ATTEMPT_HISTORY_FILTERS.dateRange ||
    filters.search.trim().length > 0;

  if (isLoading) {
    return (
      <ul
        className={cn("space-y-3 list-none", className)}
        data-testid="quiz-history-list-skeleton"
        aria-label="Loading attempts…"
        aria-busy="true"
      >
        {Array.from({ length: 10 }).map((_, i) => (
          <li key={i} aria-hidden="true">
            <Skeleton className="h-16 w-full rounded-xl" />
          </li>
        ))}
      </ul>
    );
  }

  if (error !== null && items.length === 0) {
    return (
      <div
        role="alert"
        className={cn(
          "rounded-2xl border-2 border-border bg-card p-6 sm:p-8 brutal-shadow-sm",
          className,
        )}
        data-testid="quiz-history-list-error"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl border-2 border-border bg-destructive text-destructive-foreground brutal-shadow-xs">
            <AlertCircleIcon className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-foreground">
              Failed to load attempts
            </p>
            <p className="text-xs text-muted-foreground">
              Something went wrong while fetching your quiz history. Try again
              in a moment.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="mt-1 h-10 rounded-full"
            onClick={() => {
              void refresh();
            }}
            data-testid="quiz-history-list-retry"
          >
            <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    if (hasActiveFilters) {
      return (
        <div className={className} data-testid="quiz-history-list-empty">
          <EmptyState
            icon={SearchXIcon}
            headingLevel="h2"
            title="No matching attempts"
            description="No quiz attempts match your current filters. Try adjusting or clearing them to see your full history."
            actions={
              onResetFilters
                ? [
                    {
                      label: "Reset filters",
                      onClick: onResetFilters,
                      icon: RotateCcwIcon,
                    },
                    {
                      label: "Browse quizzes",
                      href: "/quizzes",
                      variant: "outline",
                    },
                  ]
                : [
                    {
                      label: "Browse quizzes",
                      href: "/quizzes",
                    },
                  ]
            }
          />
        </div>
      );
    }

    return (
      <div className={className} data-testid="quiz-history-list-empty">
        <EmptyState
          icon={ClipboardListIcon}
          headingLevel="h2"
          title="No attempts yet"
          description="You haven't completed any quizzes yet. Start a quiz to see your history here."
          actions={[
            {
              label: "Browse quizzes",
              href: "/quizzes",
            },
          ]}
        />
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)} data-testid="quiz-history-list">
      <ul
        className="overflow-hidden rounded-2xl border-2 border-border bg-card divide-y-2 divide-border/20 brutal-shadow-sm list-none"
        aria-label="Your quiz attempts"
      >
        {items.map((row) => (
          <QuizHistoryRow key={row.id} row={row} />
        ))}
      </ul>

      {error !== null ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border bg-destructive/10 px-4 py-3 text-sm brutal-shadow-xs"
          data-testid="quiz-history-list-load-more-error"
        >
          <span className="text-foreground">
            Could not load more attempts. Try again.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            onClick={() => {
              void loadMore();
            }}
          >
            <RefreshCwIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : null}

      <LoadMoreButton
        hasMore={hasMore}
        isLoading={isLoadingMore}
        onLoadMore={() => {
          void loadMore();
        }}
        label="Load more"
        loadingLabel="Loading…"
        data-testid="quiz-history-list-load-more"
      />
    </div>
  );
}
