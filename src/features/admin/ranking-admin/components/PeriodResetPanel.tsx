"use client";

import { useCallback, useState } from "react";

import { AlertTriangle, Loader2 } from "lucide-react";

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

import { useResetRankingPeriod } from "../hooks/useResetRankingPeriod";
import {
  RANKING_RESET_CONFIRM_KEY,
  RANKING_RESET_CONFIRM_STRING,
  RANKING_RESET_IRREVERSIBILITY_NOTICE,
  RANKING_RESET_LABEL,
} from "../ranking-confirm-strings";

import { RankingCooldownNotice } from "./RankingCooldownNotice";
import { RankingCrossUserImpactWarning } from "./RankingCrossUserImpactWarning";
import { RankingJobStatusPanel } from "./RankingJobStatusPanel";

import type { ResettableRankingPeriod } from "../../services/ranking-admin.service";

const RESET_PERIOD_OPTIONS: ReadonlyArray<{
  value: ResettableRankingPeriod;
  label: string;
}> = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export interface PeriodResetPanelProps {
  initialPeriodIdentifier?: ResettableRankingPeriod;
}

export function PeriodResetPanel({
  initialPeriodIdentifier = "weekly",
}: PeriodResetPanelProps): React.ReactElement {
  const [periodIdentifier, setPeriodIdentifier] =
    useState<ResettableRankingPeriod>(initialPeriodIdentifier);
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const {
    trigger,
    jobStatus,
    affectedUserCount,
    error,
    isRunning,
    cooldownRemaining,
    showCrossUserWarning,
  } = useResetRankingPeriod({
    periodIdentifier,
  });

  const handleConfirm = useCallback(async () => {
    try {
      const result = await trigger({
        periodIdentifier,
        confirmString: RANKING_RESET_CONFIRM_STRING,
      });
      toast.success(
        "Ranking period reset",
        `Reset ${periodIdentifier} rankings (${result.affectedUsers} user${result.affectedUsers === 1 ? "" : "s"} affected).`,
      );
    } catch (err) {
      pushErrorToast(toast, err, "Couldn't reset ranking period");
    } finally {
      setConfirmOpen(false);
    }
  }, [trigger, periodIdentifier, toast]);

  const isButtonDisabled = isRunning || cooldownRemaining !== null;

  return (
    <Card
      data-testid="period-reset-panel"
      className="h-full flex flex-col border-destructive/25 dark:border-destructive/30"
    >
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex aspect-square size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <AlertTriangle className="size-4" aria-hidden="true" />
            </div>
            <CardTitle
              role="heading"
              aria-level={2}
              className="text-base font-semibold text-destructive"
            >
              {RANKING_RESET_LABEL}
            </CardTitle>
          </div>
          <Badge variant="destructive" className="text-xs shrink-0">
            Destructive
          </Badge>
        </div>
        <CardDescription className="leading-relaxed">
          Roll over a competition cycle by archiving current standings and
          resetting that period&apos;s XP to 0. Lifetime All-time XP is
          preserved.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        {/* Period selector */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="period-reset-period-select">Competition period</Label>
          <Select
            value={periodIdentifier}
            onValueChange={(value) =>
              setPeriodIdentifier(value as ResettableRankingPeriod)
            }
            disabled={isRunning}
          >
            <SelectTrigger
              id="period-reset-period-select"
              aria-describedby="period-reset-period-desc"
              data-testid="period-reset-period-input"
              className="w-full"
            >
              <SelectValue placeholder="Select a period to reset" />
            </SelectTrigger>
            <SelectContent>
              {RESET_PERIOD_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p
            id="period-reset-period-desc"
            className="text-xs text-muted-foreground"
          >
            Use for missed UTC rollover recovery or starting a fresh seasonal
            cycle.
          </p>
        </div>

        {/* Concise cross-user impact note */}
        {showCrossUserWarning ? (
          <RankingCrossUserImpactWarning
            affectedUserCount={affectedUserCount}
          />
        ) : null}

        {/* Cooldown notice */}
        <RankingCooldownNotice cooldownRemaining={cooldownRemaining} />

        {/* Job status (renders only while running, completed, or failed) */}
        <RankingJobStatusPanel
          jobStatus={jobStatus}
          affectedUserCount={affectedUserCount}
          error={error}
          requestId={error?.requestId}
        />

        {/* Bottom-aligned action trigger */}
        <div className="mt-auto pt-1">
          <Button
            variant="destructive"
            data-testid="period-reset-trigger-button"
            onClick={() => setConfirmOpen(true)}
            disabled={isButtonDisabled}
            className="gap-2"
          >
            {isRunning ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Resetting…</span>
              </>
            ) : (
              "Reset Period"
            )}
          </Button>
        </div>
      </CardContent>

      {/* Typed-confirm dialog */}
      <TypedConfirmDialog
        open={confirmOpen}
        operation={RANKING_RESET_CONFIRM_KEY}
        expectedConfirmString={RANKING_RESET_CONFIRM_STRING}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
        pending={isRunning}
        previousError={error}
      >
        <p
          data-testid="period-reset-irreversibility-notice"
          className="rounded-md border border-destructive/30 bg-destructive/10 dark:bg-destructive/15 p-3 text-sm text-foreground"
        >
          {RANKING_RESET_IRREVERSIBILITY_NOTICE}
        </p>
      </TypedConfirmDialog>
    </Card>
  );
}
