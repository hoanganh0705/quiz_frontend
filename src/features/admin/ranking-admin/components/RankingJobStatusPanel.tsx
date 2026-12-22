"use client";

import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import { ApiError } from "@/lib/api/core/ApiError";

import { RequestIdBanner } from "@/features/admin/components/RequestIdBanner";

import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";

import type { RankingJobStatus } from "../ranking-admin-types";

export interface RankingJobStatusPanelProps {
  jobStatus: RankingJobStatus | null;
  affectedUserCount: number | null;
  error: ApiError | null;
  requestId?: string;
}

function RunningState() {
  return (
    <div
      data-testid="ranking-job-status-running"
      role="status"
      aria-live="polite"
      className="flex flex-col gap-2.5 rounded-lg border border-brand/25 bg-brand/10 dark:bg-brand/15 px-3.5 py-3"
    >
      <div className="flex items-center gap-2">
        <Loader2
          className="size-4 animate-spin text-brand shrink-0"
          aria-hidden="true"
        />
        <span className="text-sm font-medium text-foreground">
          Processing ranking operation…
        </span>
      </div>
      <Skeleton className="h-1.5 w-full rounded-full bg-brand/20 dark:bg-brand/30" />
    </div>
  );
}

function CompletedState({
  affectedUserCount,
}: {
  affectedUserCount: number | null;
}) {
  return (
    <div
      data-testid="ranking-job-status-completed"
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 rounded-lg border border-success/30 bg-success/10 dark:bg-success/15 px-3.5 py-2.5"
    >
      <div className="flex items-center gap-2 min-w-0">
        <CheckCircle2
          className="size-4 shrink-0 text-success"
          aria-hidden="true"
        />
        <span className="text-sm font-medium text-foreground truncate">
          {affectedUserCount !== null ? (
            <>
              Completed ·{" "}
              <strong className="font-mono font-semibold tabular-nums">
                {affectedUserCount.toLocaleString()}
              </strong>{" "}
              user{affectedUserCount === 1 ? "" : "s"} affected
            </>
          ) : (
            "Completed · All eligible users processed"
          )}
        </span>
      </div>
      <Badge
        variant="outline"
        className="shrink-0 border-success/35 bg-success/15 text-success text-xs font-medium"
      >
        Done
      </Badge>
    </div>
  );
}

function FailedState({
  error,
  requestId,
}: {
  error: ApiError | null;
  requestId?: string;
}) {
  return (
    <div
      data-testid="ranking-job-status-failed"
      role="alert"
      aria-live="assertive"
      className="flex flex-col items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 dark:bg-destructive/15 px-3.5 py-3"
    >
      <div className="flex items-center gap-2">
        <XCircle
          className="size-4 shrink-0 text-destructive"
          aria-hidden="true"
        />
        <span className="text-sm font-semibold text-destructive">
          Operation failed
        </span>
      </div>
      <p className="text-xs sm:text-sm text-foreground leading-relaxed">
        {error?.detail ?? error?.message ?? "An unexpected error occurred."}
      </p>
      {requestId && error ? <RequestIdBanner error={error} /> : null}
    </div>
  );
}

export function RankingJobStatusPanel({
  jobStatus,
  affectedUserCount,
  error,
  requestId,
}: RankingJobStatusPanelProps) {
  if (jobStatus === "pending" || jobStatus === "running") {
    return <RunningState />;
  }

  if (jobStatus === "completed") {
    return <CompletedState affectedUserCount={affectedUserCount} />;
  }

  if (jobStatus === "failed") {
    return <FailedState error={error} requestId={requestId} />;
  }

  return null;
}
