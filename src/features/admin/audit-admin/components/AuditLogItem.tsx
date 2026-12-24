"use client";

import { memo } from "react";

import { formatTimestamp } from "@/shared/utils/date-utils";

import type { AuditLogEntryDto } from "../types";

function formatAction(action: string): string {
  return action
    .split(".")
    .map((part) =>
      part
        .split("_")
        .map((w) => (w.length === 0 ? w : w[0]!.toUpperCase() + w.slice(1)))
        .join(" "),
    )
    .join(" › ");
}

export interface AuditLogItemProps {
  entry: AuditLogEntryDto;

  onClick: (entry: AuditLogEntryDto) => void;
}

function getActionBadgeStyle(action: string): string {
  const lower = action.toLowerCase();
  if (lower.includes("delete") || lower.includes("revoke") || lower.includes("ban")) {
    return "bg-destructive/15 text-destructive border-2 border-border";
  }
  if (lower.includes("grant") || lower.includes("create") || lower.includes("add")) {
    return "bg-accent text-accent-foreground border-2 border-border";
  }
  return "bg-muted text-foreground border-2 border-border";
}

export const AuditLogItem = memo(function AuditLogItem({
  entry,
  onClick,
}: AuditLogItemProps): React.ReactElement {
  const handleClick = () => {
    onClick(entry);
  };

  const formattedAction = formatAction(entry.action);
  const badgeStyle = getActionBadgeStyle(entry.action);

  return (
    <button
      type="button"
      aria-label={`View audit entry for ${formattedAction} on ${entry.targetType}`}
      className="group w-full cursor-pointer rounded-2xl border-2 border-border bg-card p-3.5 sm:p-4 text-left brutal-shadow-xs transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={handleClick}
      data-testid="audit-log-item"
      data-entry-id={entry.id}
    >
      <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[minmax(200px,1.25fr)_1fr_auto] lg:grid-cols-[minmax(240px,1.45fr)_1fr_150px_100px_auto] sm:items-center sm:gap-4">
        {/* Col 1: Action Badge (+ Mobile Timestamp) */}
        <div className="flex items-center justify-between gap-2 min-w-0 sm:justify-start">
          <span
            className={`inline-flex max-w-full min-w-0 items-center rounded-full px-3 py-0.5 font-mono text-xs font-semibold ${badgeStyle}`}
            title={formattedAction}
            data-testid="audit-log-item-action"
          >
            <span className="truncate">{formattedAction}</span>
          </span>
          {/* Mobile-only timestamp */}
          <span className="sm:hidden font-mono text-xs text-muted-foreground whitespace-nowrap shrink-0">
            {formatTimestamp(entry.timestamp)}
          </span>
        </div>

        {/* Col 2: Target */}
        <div
          className="flex items-center gap-1.5 text-xs min-w-0"
          data-testid="audit-log-item-target"
        >
          <span className="font-semibold text-foreground shrink-0">
            {entry.targetType}
          </span>
          <span className="font-mono text-muted-foreground truncate">
            {entry.targetId}
          </span>
        </div>

        {/* Col 3: Actor */}
        <div
          className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0"
          data-testid="audit-log-item-actor"
        >
          <span className="shrink-0 text-muted-foreground/70">by</span>
          <span className="font-mono text-foreground/80 truncate">
            {entry.actorId}
          </span>
        </div>

        {/* Col 4: Request ID (Desktop only) */}
        <div
          className="hidden lg:block font-mono text-xs text-muted-foreground/80 truncate"
          data-testid="audit-log-item-request-id"
        >
          {entry.requestId ? `${entry.requestId.slice(0, 10)}…` : "—"}
        </div>

        {/* Col 5: Timestamp (Tablet & Desktop) */}
        <div
          className="hidden sm:block text-right font-mono text-xs text-muted-foreground whitespace-nowrap"
          data-testid="audit-log-item-timestamp"
        >
          {formatTimestamp(entry.timestamp)}
        </div>
      </div>
    </button>
  );
});
