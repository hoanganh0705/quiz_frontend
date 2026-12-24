"use client";

import { useId } from "react";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

import type { LeaderboardPeriod } from "@/features/leaderboard/services/leaderboard.service";

export interface LeaderboardPeriodSelectorProps {
  period: LeaderboardPeriod;

  onChange: (period: LeaderboardPeriod) => void;

  className?: string;
}

interface PeriodOption {
  value: LeaderboardPeriod;
  label: string;
}

const PERIOD_OPTIONS: readonly PeriodOption[] = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "all_time", label: "All-time" },
];

export function LeaderboardPeriodSelector({
  period,
  onChange,
  className,
}: LeaderboardPeriodSelectorProps) {
  const groupLabelId = useId();

  return (
    <div
      role="group"
      aria-labelledby={groupLabelId}
      className={cn(
        "inline-flex h-11 sm:h-10 items-center gap-1 rounded-xl border-2 border-border bg-muted p-1",
        className,
      )}
    >
      <span id={groupLabelId} className="sr-only">
        Leaderboard period
      </span>
      {PERIOD_OPTIONS.map((option) => {
        const isSelected = option.value === period;
        return (
          <Button
            key={option.value}
            type="button"
            variant={isSelected ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={isSelected}
            onClick={() => {
              if (!isSelected) {
                onChange(option.value);
              }
            }}
            className={cn(
              "h-full rounded-lg px-3.5 text-xs sm:text-sm font-bold",
              !isSelected && "text-muted-foreground hover:bg-card hover:text-foreground",
            )}
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}
