import { cn } from "@/shared/utils/merge-class-names";

import type { LucideIcon } from "lucide-react";
import type * as React from "react";

export type MetricCardTone =
  | "default"
  | "yellow"
  | "emerald"
  | "amber"
  | "rose"
  | "accent";

const ICON_TONE_CLASSES: Readonly<Record<MetricCardTone, string>> = {
  default: "bg-muted text-foreground",
  yellow: "bg-brutal-yellow text-sidebar-accent-foreground",
  emerald:
    "bg-emerald-400/35 text-emerald-950 dark:bg-emerald-500/25 dark:text-emerald-200",
  amber:
    "bg-amber-400/35 text-amber-950 dark:bg-amber-500/25 dark:text-amber-200",
  rose: "bg-rose-400/30 text-rose-950 dark:bg-rose-500/25 dark:text-rose-200",
  accent: "bg-accent text-foreground",
};

export interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  sublabel?: React.ReactNode;
  icon: LucideIcon;
  tone?: MetricCardTone;
  className?: string;
  "data-testid"?: string;
}

export function MetricCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = "default",
  className,
  "data-testid": testId,
}: MetricCardProps) {
  return (
    <div
      data-testid={testId}
      className={cn(
        "rounded-2xl border-2 border-border bg-card p-4 brutal-shadow-sm flex flex-col justify-between gap-3",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-muted-foreground">{label}</span>
        <span
          className={cn(
            "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-border brutal-shadow-xs",
            ICON_TONE_CLASSES[tone],
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div>
        <div className="font-mono text-2xl font-extrabold tabular-nums text-foreground">
          {value}
        </div>
        {sublabel ? (
          <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
            {sublabel}
          </p>
        ) : null}
      </div>
    </div>
  );
}
