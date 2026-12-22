"use client";

import { useCallback, useState } from "react";

import { Info, Loader2, RefreshCw } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { TypedConfirmDialog } from "@/features/admin/components/TypedConfirmDialog";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";

import { useRecalculateRanking } from "../hooks/useRecalculateRanking";
import {
  RANKING_RECALCULATE_CONFIRM_KEY,
  RANKING_RECALCULATE_CONFIRM_STRING,
  RANKING_RECALCULATE_IRREVERSIBILITY_NOTICE,
  RANKING_RECALCULATE_LABEL,
} from "../ranking-confirm-strings";

import { RankingCooldownNotice } from "./RankingCooldownNotice";
import { RankingJobStatusPanel } from "./RankingJobStatusPanel";

import type { AdminRankingPeriod } from "../../services/ranking-admin.service";

const ALL_PERIODS_SENTINEL = "__all__";
type RecalculateScopeValue = typeof ALL_PERIODS_SENTINEL | AdminRankingPeriod;

const RECALCULATE_SCOPE_OPTIONS: ReadonlyArray<{
  value: RecalculateScopeValue;
  label: string;
}> = [
  {
    value: ALL_PERIODS_SENTINEL,
    label: "All periods (Daily, Weekly, Monthly, All-time)",
  },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "all_time", label: "All-time" },
];

export interface RecalculateRankingPanelProps {
  initialScopeFilter?: AdminRankingPeriod;
}

export function RecalculateRankingPanel({
  initialScopeFilter,
}: RecalculateRankingPanelProps): React.ReactElement {
  const [scopeFilter, setScopeFilter] = useState<RecalculateScopeValue>(
    initialScopeFilter ?? ALL_PERIODS_SENTINEL,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);

  const toast = useToast();
  const { trigger, jobStatus, error, isRunning, cooldownRemaining } =
    useRecalculateRanking();

  const handleConfirm = useCallback(async () => {
    const selectedPeriod =
      scopeFilter === ALL_PERIODS_SENTINEL ? undefined : scopeFilter;
    try {
      await trigger({ scopeFilter: selectedPeriod });
      toast.success(
        "Ranking recalculation completed",
        selectedPeriod
          ? `Recalculated rankings for "${selectedPeriod}".`
          : "Recalculated rankings for all periods.",
      );
    } catch (err) {
      pushErrorToast(toast, err, "Couldn't recalculate rankings");
    } finally {
      setConfirmOpen(false);
    }
  }, [trigger, scopeFilter, toast]);

  const isButtonDisabled = isRunning || cooldownRemaining !== null;

  return (
    <Card
      data-testid="recalculate-ranking-panel"
      className="h-full flex flex-col border-border"
    >
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex aspect-square size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <RefreshCw className="size-4" aria-hidden="true" />
            </div>
            <CardTitle
              role="heading"
              aria-level={2}
              className="text-base font-semibold text-foreground"
            >
              {RANKING_RECALCULATE_LABEL}
            </CardTitle>
          </div>
          <Badge variant="outline" className="text-xs shrink-0">
            Maintenance
          </Badge>
        </div>
        <CardDescription className="leading-relaxed">
          Recompute leaderboard positions across all ranked players from their
          stored XP totals without altering any player&apos;s earned XP.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        {/* Scope selector */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="recalculate-scope-filter">Period scope</Label>
          <Select
            value={scopeFilter}
            onValueChange={(value) =>
              setScopeFilter(value as RecalculateScopeValue)
            }
            disabled={isRunning}
          >
            <SelectTrigger
              id="recalculate-scope-filter"
              aria-describedby="recalculate-scope-filter-desc"
              data-testid="recalculate-scope-filter-input"
              className="w-full"
            >
              <SelectValue placeholder="Select period scope" />
            </SelectTrigger>
            <SelectContent>
              {RECALCULATE_SCOPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p
            id="recalculate-scope-filter-desc"
            className="text-xs text-muted-foreground"
          >
            Choose one competition window or recompute all four periods at once.
          </p>
        </div>

        {/* Non-destructive note mirroring Reset panel rhythm */}
        <div
          role="note"
          className="flex items-start gap-2.5 border-l-2 border-brand/60 pl-3 py-1 text-xs text-muted-foreground"
        >
          <Info
            className="mt-0.5 size-3.5 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p className="leading-relaxed text-pretty">
            Safe recovery operation: re-orders dense ranks and refreshes
            leaderboard caches immediately.
          </p>
        </div>

        {/* Cooldown notice */}
        <RankingCooldownNotice cooldownRemaining={cooldownRemaining} />

        {/* Job status (renders only while running, completed, or failed) */}
        <RankingJobStatusPanel
          jobStatus={jobStatus}
          affectedUserCount={null}
          error={error}
          requestId={error?.requestId}
        />

        {/* Bottom-aligned action trigger */}
        <div className="mt-auto pt-1">
          <Button
            data-testid="recalculate-ranking-trigger-button"
            onClick={() => setConfirmOpen(true)}
            disabled={isButtonDisabled}
            className="gap-2"
          >
            {isRunning ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Recalculating…</span>
              </>
            ) : (
              "Recalculate Rankings"
            )}
          </Button>
        </div>
      </CardContent>

      {/* Typed-confirm dialog */}
      <TypedConfirmDialog
        open={confirmOpen}
        operation={RANKING_RECALCULATE_CONFIRM_KEY}
        expectedConfirmString={RANKING_RECALCULATE_CONFIRM_STRING}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
        pending={isRunning}
        previousError={error}
      >
        <p
          data-testid="recalculate-ranking-irreversibility-notice"
          className="rounded-md border border-warning/30 bg-warning/10 dark:bg-warning/15 p-3 text-sm text-foreground"
        >
          {RANKING_RECALCULATE_IRREVERSIBILITY_NOTICE}
        </p>
      </TypedConfirmDialog>
    </Card>
  );
}
