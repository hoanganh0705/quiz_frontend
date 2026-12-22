"use client";

import { useCallback, useState } from "react";

import { CheckCircle2, Info, Loader2, ShieldCheck } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

import { useCheckRankingConsistency } from "../hooks/useCheckRankingConsistency";

import { RankingInconsistencyTable } from "./RankingInconsistencyTable";
import { RankingJobStatusPanel } from "./RankingJobStatusPanel";

export function ConsistencyCheckPanel(): React.ReactElement {
  const toast = useToast();
  const [hasTriggered, setHasTriggered] = useState(false);

  const {
    trigger,
    inconsistencies,
    totalCount,
    fixedCount,
    checkedAt,
    error,
    isRunning,
    isPartialResult,
    reset,
  } = useCheckRankingConsistency();

  const handleTrigger = useCallback(async () => {
    setHasTriggered(true);
    try {
      await trigger();
      toast.success(
        "Consistency check complete",
        "Leaderboard integrity scan finished.",
      );
    } catch (err) {
      pushErrorToast(toast, err, "Consistency check failed");
    }
  }, [trigger, toast]);

  const handleReset = useCallback(() => {
    setHasTriggered(false);
    reset();
  }, [reset]);

  const formattedCheckedAt = checkedAt
    ? checkedAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  return (
    <Card data-testid="consistency-check-panel" className="border-border">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex aspect-square size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <CardTitle
              role="heading"
              aria-level={2}
              className="text-base font-semibold text-foreground"
            >
              Consistency &amp; Data Integrity
            </CardTitle>
            <CardDescription className="max-w-2xl">
              Audit ranking tables for XP mismatches and missing positions,
              automatically repairing missing ranks where possible.
            </CardDescription>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          {!isRunning && hasTriggered && checkedAt !== null ? (
            <Button
              variant="outline"
              size="sm"
              data-testid="consistency-check-reset-button"
              onClick={handleReset}
            >
              Clear Results
            </Button>
          ) : null}
          <Button
            size="sm"
            data-testid="consistency-check-trigger-button"
            onClick={handleTrigger}
            disabled={isRunning}
            className="gap-2"
          >
            {isRunning ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Scanning…</span>
              </>
            ) : (
              <span>Run Consistency Check</span>
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {/* Partial result notice */}
        {isPartialResult && totalCount !== null && totalCount > 0 ? (
          <div
            data-testid="consistency-check-partial-notice"
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 dark:bg-warning/15 px-3.5 py-3 text-sm text-foreground"
          >
            <Info
              className="mt-0.5 size-4 shrink-0 text-warning"
              aria-hidden="true"
            />
            <span>
              The check returned a summary only —{" "}
              <strong className="font-mono font-semibold tabular-nums">
                {totalCount.toLocaleString()}
              </strong>{" "}
              issue{totalCount === 1 ? "" : "s"} detected.
            </span>
          </div>
        ) : null}

        {/* Loading skeleton */}
        {isRunning ? (
          <div
            data-testid="consistency-check-skeleton"
            className="flex flex-col gap-2.5 rounded-lg border border-border/70 bg-muted/20 p-4"
          >
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : null}

        {/* Job status on error (includes RequestIdBanner) */}
        {error ? (
          <RankingJobStatusPanel
            jobStatus="failed"
            affectedUserCount={null}
            error={error}
            requestId={error.requestId}
          />
        ) : null}

        {/* Empty state — zero inconsistencies */}
        {!isRunning && hasTriggered && totalCount === 0 && !error ? (
          <div
            data-testid="consistency-check-empty-state"
            role="status"
            className="flex items-start gap-3 rounded-lg border border-success/30 bg-success/10 dark:bg-success/15 px-4 py-3.5 text-sm text-foreground"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-success"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-success">
                Rankings are fully consistent
              </span>
              <span className="text-xs text-foreground/80">
                No discrepancies found between recorded attempt XP and
                leaderboard standings.
                {formattedCheckedAt ? (
                  <>
                    {" "}
                    Verified at{" "}
                    <span className="font-mono tabular-nums">
                      {formattedCheckedAt}
                    </span>
                    .
                  </>
                ) : null}
              </span>
            </div>
          </div>
        ) : null}

        {/* Inconsistency table */}
        {!isRunning && hasTriggered && inconsistencies.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground px-0.5">
              <span>
                Found{" "}
                <strong className="font-mono font-semibold tabular-nums text-foreground">
                  {(totalCount ?? inconsistencies.length).toLocaleString()}
                </strong>{" "}
                {(totalCount ?? inconsistencies.length) === 1
                  ? "issue"
                  : "issues"}
                {fixedCount !== null && fixedCount > 0 ? (
                  <>
                    {" "}
                    · Auto-repaired{" "}
                    <strong className="font-mono font-semibold tabular-nums text-success">
                      {fixedCount.toLocaleString()}
                    </strong>
                  </>
                ) : null}
              </span>
              {formattedCheckedAt ? (
                <span>
                  Scanned at{" "}
                  <span className="font-mono tabular-nums">
                    {formattedCheckedAt}
                  </span>
                </span>
              ) : null}
            </div>
            <RankingInconsistencyTable
              inconsistencies={inconsistencies}
              isLoading={false}
            />
          </div>
        ) : null}

        {/* Quiet resting status bar before first scan */}
        {!isRunning && !hasTriggered ? (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-border/70 bg-muted/30 px-4 py-3 text-xs sm:text-sm text-muted-foreground">
            <span>
              No scan executed in this session. Run a check anytime to verify
              XP totals and assigned rank positions.
            </span>
            <span className="font-mono text-xs text-foreground/70 shrink-0">
              Auto-repairs missing ranks
            </span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
