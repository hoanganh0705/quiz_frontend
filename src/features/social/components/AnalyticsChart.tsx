"use client";

import type { ReactElement } from "react";

import type { AnalyticsWidgetId } from "@/features/social/types/analytics";

export interface AnalyticsWidget {
  id: AnalyticsWidgetId;
  value: number;
  label: string;
  description?: string;
}

interface AnalyticsChartProps {
  widget: AnalyticsWidget;
}

export function AnalyticsChart({
  widget,
}: AnalyticsChartProps): ReactElement {
  const { id, value, label, description } = widget;
  return (
    <figure
      role="figure"
      data-testid={`analytics-chart-${id}`}
      aria-label={label}
      aria-describedby={description ? `analytics-chart-${id}-desc` : undefined}
      className="flex flex-col gap-1 rounded-xl border border-border bg-card p-4"
    >
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="font-mono text-2xl font-semibold tabular-nums">
        {value.toLocaleString()}
      </dd>
      {description ? (
        <p
          id={`analytics-chart-${id}-desc`}
          className="text-xs text-muted-foreground"
        >
          {description}
        </p>
      ) : null}
    </figure>
  );
}
