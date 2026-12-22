"use client";

import { memo, useCallback, useMemo } from "react";

import { CommentReportActionMenu } from "@/features/admin/comment-moderation/components/CommentReportActionMenu";

import { Badge } from "@/components/ui/Badge";

import { cn } from "@/shared/utils/merge-class-names";

import type { CommentReportConsumerAction } from "@/features/admin/comment-moderation/action-enum";
import type {
  CommentReportDto,
  CommentReportState,
} from "@/features/admin/comment-moderation/admin-comment-report-types";

export type CommentRowStatus = "pending" | "resolved";

const STATUS_PILL_VIEW: Readonly<
  Record<
    CommentReportState,
    { label: string; pill: CommentRowStatus; tone: "amber" | "emerald" }
  >
> = Object.freeze({
  open: { label: "Pending", pill: "pending", tone: "amber" },
  reviewed: { label: "Reviewed", pill: "resolved", tone: "emerald" },
  dismissed: { label: "Dismissed", pill: "resolved", tone: "emerald" },
  actioned: { label: "Actioned", pill: "resolved", tone: "emerald" },
});

function formatRowTimestamp(value: string | null | undefined): string {
  if (typeof value !== "string" || value.length === 0) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

function formatReason(reason: string): string {
  if (!reason) return "Reported comment";
  return reason
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export interface CommentReportItemProps {
  report: CommentReportDto;
  commentAuthorId: string | null;
  onSelect: (report: CommentReportDto) => void;
  onAction: (
    action: CommentReportConsumerAction,
    report: CommentReportDto,
  ) => void;
  selected?: boolean;
  className?: string;
}

export const CommentReportItem = memo(function CommentReportItem({
  report,
  commentAuthorId,
  onSelect,
  onAction,
  selected = false,
  className,
}: CommentReportItemProps): React.ReactElement {
  const statusView = useMemo(
    () => STATUS_PILL_VIEW[report.status],
    [report.status],
  );

  const timestampValue = useMemo(() => {
    return statusView.pill === "resolved" ? report.updatedAt : report.createdAt;
  }, [statusView.pill, report.updatedAt, report.createdAt]);

  const timestampLabel = useMemo(() => {
    const formatted = formatRowTimestamp(timestampValue);
    return formatted.length === 0 ? "" : formatted;
  }, [timestampValue]);

  const reasonLabel = useMemo(
    () => formatReason(report.reason),
    [report.reason],
  );

  const handleRowClick = useCallback(() => {
    onSelect(report);
  }, [report, onSelect]);

  const handleRowKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect(report);
      }
    },
    [report, onSelect],
  );

  const handleAction = useCallback(
    (action: CommentReportConsumerAction) => {
      onAction(action, report);
    },
    [report, onAction],
  );

  return (
    <div
      role="listitem"
      data-testid={`comment-report-row-${report.reportId}`}
      data-state={report.status}
      data-selected={selected ? "true" : undefined}
      className={cn(
        "group relative flex w-full items-start gap-3 rounded-lg border border-border bg-card p-3.5 text-left transition-colors duration-150 shadow-2xs",
        "hover:border-input hover:bg-muted/40",
        selected
          ? "border-brand/60 bg-brand/5 ring-1 ring-brand/20 shadow-xs"
          : "",
        className ?? "",
      )}
    >
      {/* Clickable content area */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Inspect ${reasonLabel} report`}
        onClick={handleRowClick}
        onKeyDown={handleRowKeyDown}
        className="flex flex-1 flex-col gap-1.5 overflow-hidden cursor-pointer rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-semibold text-foreground text-sm tracking-tight truncate"
            data-testid={`comment-report-row-reason-${report.reportId}`}
          >
            {reasonLabel}
          </span>
          {timestampLabel ? (
            <span
              className="font-mono text-xs tabular-nums text-muted-foreground shrink-0"
              data-testid={`comment-report-row-timestamp-${report.reportId}`}
            >
              {timestampLabel}
            </span>
          ) : null}
        </div>

        {report.details ? (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            &ldquo;{report.details}&rdquo;
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            No additional notes provided by reporter.
          </p>
        )}
      </div>

      {/* Status pill & actions */}
      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
        <Badge
          variant="outline"
          data-testid={`comment-report-row-pill-${report.reportId}`}
          data-pill={statusView.pill}
          className={cn(
            "text-xs font-medium px-2 py-0.5",
            statusView.tone === "emerald"
              ? "border-success/30 bg-success/15 text-success dark:bg-success/20"
              : "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300",
          )}
        >
          {statusView.label}
        </Badge>

        <div
          data-testid={`comment-report-row-actions-${report.reportId}`}
          className="shrink-0"
        >
          <CommentReportActionMenu
            report={report}
            commentAuthorId={commentAuthorId}
            onAction={handleAction}
          />
        </div>
      </div>
    </div>
  );
});
