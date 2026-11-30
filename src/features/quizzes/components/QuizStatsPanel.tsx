"use client";

import { useMemo } from "react";

import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import { formatShortDate } from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

import type { ApiError } from "@/lib/api";
import type { QuizStatsHistoryPointDto } from "@/lib/api/generated/schemas/quizStatsHistoryPointDto";
import type { QuizStatsResponseDto } from "@/lib/api/generated/schemas/quizStatsResponseDto";

const NUMBER_FORMAT = new Intl.NumberFormat("en-US");
const ZERO_STATS: Omit<QuizStatsResponseDto, "quizId"> = {
  totalAttempts: 0,
  uniquePlayers: 0,
  averageScore: 0,
  averageRating: 0,
  bookmarkCount: 0,
  completionRate: 0,
  popularityScore: 0,
  trendingScore: 0,
  commentsCount: 0,
  recentActivity: [],
};

const PANEL = "rounded-xl border bg-card p-4 shadow-sm sm:p-6";
const METRIC_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-4";
const METRIC = "min-w-0 rounded-lg border bg-background p-3";
const METRIC_LABEL = "text-xs font-medium text-muted-foreground";
const METRIC_VALUE =
  "mt-1 block font-mono text-xl font-semibold tabular-nums text-foreground";
const CHART_WIDTH = 560;
const CHART_HEIGHT = 112;
const CHART_PAD_X = 6;
const CHART_PAD_Y = 8;

function QuizActivityTrendChart({
  points,
}: {
  points: readonly QuizStatsHistoryPointDto[];
}) {
  const sorted = useMemo(
    () => [...points].sort((a, b) => a.date.localeCompare(b.date)),
    [points],
  );

  const summary = useMemo(() => {
    if (sorted.length === 0) return null;
    const maxAttempts = sorted.reduce(
      (max, point) => Math.max(max, point.attempts, point.completions),
      0,
    );
    if (maxAttempts === 0) return null;

    let peakPoint = sorted[0]!;
    for (const point of sorted) {
      if (point.attempts > peakPoint.attempts) {
        peakPoint = point;
      }
    }

    const innerWidth = CHART_WIDTH - CHART_PAD_X * 2;
    const innerHeight = CHART_HEIGHT - CHART_PAD_Y * 2;
    const step = innerWidth / sorted.length;
    const barWidth = Math.max(3, Math.min(14, step - 3));

    const bars = sorted.map((point, index) => {
      const x = CHART_PAD_X + index * step + (step - barWidth) / 2;
      const attemptHeight =
        point.attempts > 0
          ? Math.max(3, Math.round((point.attempts / maxAttempts) * innerHeight))
          : 0;
      const completionHeight =
        point.completions > 0
          ? Math.max(
              3,
              Math.round((point.completions / maxAttempts) * innerHeight),
            )
          : 0;
      return {
        point,
        x,
        barWidth,
        attemptY: CHART_HEIGHT - CHART_PAD_Y - attemptHeight,
        attemptHeight,
        completionY: CHART_HEIGHT - CHART_PAD_Y - completionHeight,
        completionHeight,
      };
    });

    return {
      bars,
      peakPoint,
      firstDate: sorted[0]!.date,
      lastDate: sorted[sorted.length - 1]!.date,
    };
  }, [sorted]);

  if (!summary) {
    return (
      <div
        className="mt-4 flex h-20 items-center justify-center rounded-lg border border-dashed bg-muted/20 px-4 text-center text-xs text-muted-foreground"
        data-testid="quiz-stats-trend-empty"
      >
        No attempt activity recorded in the last {sorted.length || 30} days.
      </div>
    );
  }

  return (
    <div
      className="mt-4 rounded-lg border bg-background p-3.5 sm:p-4 space-y-2.5"
      data-testid="quiz-stats-trend-chart"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">
          Activity trend (last {sorted.length} days)
        </span>
        <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-xs bg-brand/30"
              aria-hidden="true"
            />
            Attempts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-brand" aria-hidden="true" />
            Completions
          </span>
          <span className="font-mono tabular-nums text-foreground">
            Peak: {summary.peakPoint.attempts.toLocaleString()} on{" "}
            {formatShortDate(summary.peakPoint.date)}
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        role="img"
        aria-label={`Daily attempts and completions over the last ${sorted.length} days`}
        className="h-28 w-full overflow-visible"
      >
        <line
          x1={CHART_PAD_X}
          y1={CHART_HEIGHT - CHART_PAD_Y}
          x2={CHART_WIDTH - CHART_PAD_X}
          y2={CHART_HEIGHT - CHART_PAD_Y}
          className="stroke-border"
          strokeWidth={1}
        />
        {summary.bars.map(
          ({
            point,
            x,
            barWidth,
            attemptY,
            attemptHeight,
            completionY,
            completionHeight,
          }) => (
            <g key={point.date}>
              <title>
                {`${formatShortDate(point.date)}: ${point.attempts} attempts, ${point.completions} completions, ${point.uniquePlayers} players`}
              </title>
              {attemptHeight > 0 ? (
                <rect
                  x={x}
                  y={attemptY}
                  width={barWidth}
                  height={attemptHeight}
                  rx={2}
                  className="fill-brand/25"
                />
              ) : null}
              {completionHeight > 0 ? (
                <rect
                  x={x}
                  y={completionY}
                  width={barWidth}
                  height={completionHeight}
                  rx={2}
                  className="fill-brand"
                />
              ) : null}
            </g>
          ),
        )}
      </svg>

      <div className="flex items-center justify-between font-mono text-xs tabular-nums text-muted-foreground">
        <span>{formatShortDate(summary.firstDate)}</span>
        <span>{formatShortDate(summary.lastDate)}</span>
      </div>
    </div>
  );
}

interface MetricDefinition {
  label: string;
  value: (stats: Omit<QuizStatsResponseDto, "quizId">) => number;
  format: (value: number) => string;
}

const METRICS: readonly MetricDefinition[] = [
  {
    label: "Total attempts",
    value: (stats) => stats.totalAttempts,
    format: (value) => NUMBER_FORMAT.format(value),
  },
  {
    label: "Unique players",
    value: (stats) => stats.uniquePlayers,
    format: (value) => NUMBER_FORMAT.format(value),
  },
  {
    label: "Average score",
    value: (stats) => stats.averageScore,
    format: (value) => `${value.toFixed(1)}%`,
  },
  {
    label: "Average rating",
    value: (stats) => stats.averageRating,
    format: (value) => `${value.toFixed(1)} / 5`,
  },
  {
    label: "Bookmarks",
    value: (stats) => stats.bookmarkCount,
    format: (value) => NUMBER_FORMAT.format(value),
  },
  {
    label: "Completion rate",
    value: (stats) => stats.completionRate,
    format: (value) => `${value.toFixed(1)}%`,
  },
  {
    label: "Popularity score",
    value: (stats) => stats.popularityScore,
    format: (value) => value.toFixed(1),
  },
  {
    label: "Trending score",
    value: (stats) => stats.trendingScore,
    format: (value) => value.toFixed(1),
  },
];

export interface QuizStatsPanelProps {
  stats: QuizStatsResponseDto | null;
  isLoading?: boolean;
  noStats?: boolean;
  error?: ApiError | null;
  onRetry?: () => void | Promise<void>;
  isRetrying?: boolean;
  className?: string;
}

export interface QuizStatsPanelSkeletonProps {
  className?: string;
}

export function QuizStatsPanelSkeleton({
  className,
}: QuizStatsPanelSkeletonProps) {
  return (
    <section
      className={cn(PANEL, className)}
      aria-label="Loading quiz statistics"
      aria-busy="true"
      data-testid="quiz-stats-panel-skeleton"
    >
      <Skeleton className="mb-4 h-7 w-36" />
      <div className={METRIC_GRID} data-testid="quiz-stats-metric-skeletons">
        {METRICS.map((metric) => (
          <div key={metric.label} className={METRIC}>
            <Skeleton className="h-3 w-20 max-w-full" />
            <Skeleton className="mt-2 h-7 w-16 max-w-full" />
          </div>
        ))}
      </div>
      <Skeleton
        className="mt-4 h-20 w-full"
        data-testid="quiz-stats-sparkline-skeleton"
      />
    </section>
  );
}

export function QuizStatsPanel({
  stats,
  isLoading = false,
  noStats = false,
  error = null,
  onRetry,
  isRetrying = false,
  className,
}: QuizStatsPanelProps) {
  if (isLoading) {
    return <QuizStatsPanelSkeleton className={className} />;
  }

  if (error) {
    return (
      <section
        className={cn(PANEL, className)}
        aria-labelledby="quiz-stats-heading"
        data-testid="quiz-stats-panel"
        data-state="error"
      >
        <h2
          id="quiz-stats-heading"
          className="text-xl font-semibold text-foreground"
        >
          Quiz statistics
        </h2>
        <div
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 p-4"
          role="alert"
        >
          <p className="font-medium text-foreground">
            Statistics are temporarily unavailable
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            The rest of this quiz is still available.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-3 min-w-24"
            onClick={() => void onRetry?.()}
            disabled={isRetrying}
            data-testid="quiz-stats-retry"
          >
            {isRetrying ? "Retrying…" : "Retry"}
          </Button>
        </div>
      </section>
    );
  }

  const showZeroState = noStats || stats === null || stats.totalAttempts === 0;
  const displayStats: Omit<QuizStatsResponseDto, "quizId"> =
    showZeroState || stats === null ? ZERO_STATS : stats;

  return (
    <section
      className={cn(PANEL, className)}
      aria-labelledby="quiz-stats-heading"
      data-testid="quiz-stats-panel"
      data-state={showZeroState ? "empty" : "resolved"}
    >
      <h2
        id="quiz-stats-heading"
        className="text-xl font-semibold text-foreground"
      >
        Quiz statistics
      </h2>

      <dl className={cn(METRIC_GRID, "mt-4")}>
        {METRICS.map((metric) => {
          const value = metric.value(displayStats);
          return (
            <div
              key={metric.label}
              className={METRIC}
              data-testid="quiz-stats-metric"
            >
              <dt className={METRIC_LABEL}>{metric.label}</dt>
              <dd className={METRIC_VALUE}>{metric.format(value)}</dd>
            </div>
          );
        })}
      </dl>

      {showZeroState ? (
        <p
          className="mt-4 text-sm text-muted-foreground"
          data-testid="quiz-stats-empty-caption"
        >
          Data will populate as people play
        </p>
      ) : null}

      <QuizActivityTrendChart points={displayStats.recentActivity ?? []} />
    </section>
  );
}
