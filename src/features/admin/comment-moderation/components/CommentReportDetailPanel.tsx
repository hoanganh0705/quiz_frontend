"use client";

import { useCallback, useEffect, useRef } from "react";

import { AlertCircle, X } from "lucide-react";

import { CommentHiddenState } from "@/features/admin/comment-moderation/components/CommentReportStates";
import { useComment } from "@/features/admin/comment-moderation/hooks/useComment";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import { cn } from "@/shared/utils/merge-class-names";

import type { CommentDto } from "@/lib/api/generated/schemas";
import type { CommentReportConsumerAction } from "@/features/admin/comment-moderation/action-enum";
import type { CommentReportDto } from "@/features/admin/comment-moderation/admin-comment-report-types";

function formatTimestamp(value: string | null | undefined): string {
  if (typeof value !== "string" || value.length === 0) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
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
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function readCommentDto(value: unknown): CommentDto | null {
  if (value === null || typeof value !== "object") return null;
  const candidate = value as Partial<CommentDto>;
  if (typeof candidate.id !== "string") return null;
  if (typeof candidate.body !== "string") return null;
  if (typeof candidate.authorId !== "string") return null;
  if (typeof candidate.isHidden !== "boolean") return null;
  return candidate as CommentDto;
}

function resolveCommentAuthorDisplay(comment: CommentDto): string {
  const author = comment.author;

  const rawDisplayName = author?.displayName as unknown as string | null;
  if (typeof rawDisplayName === "string" && rawDisplayName.length > 0) {
    return rawDisplayName;
  }
  const rawUsername = author?.username as unknown as string | null;
  if (typeof rawUsername === "string" && rawUsername.length > 0) {
    return rawUsername;
  }
  return "Unknown player";
}

function resolveCommentAuthorHandle(comment: CommentDto): string | null {
  const rawUsername = comment.author?.username as unknown as string | null;
  if (typeof rawUsername === "string" && rawUsername.length > 0) {
    return `@${rawUsername}`;
  }
  return null;
}

export interface CommentReportDetailPanelProps {
  report: CommentReportDto;
  onClose: () => void;
  onRestore: (commentId: string) => void;
  onAction?: (action: CommentReportConsumerAction) => void;
  className?: string;
}

export function CommentReportDetailPanel({
  report,
  onClose,
  onRestore,
  onAction,
  className,
}: CommentReportDetailPanelProps): React.ReactElement {
  const {
    comment,
    isLoading: isCommentLoading,
    outcome: commentOutcome,
  } = useComment({ commentId: report.commentId });

  const commentDto = readCommentDto(comment);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const captureScroll = useCallback(() => {
    const node = scrollRef.current;
    if (node === null) return;
    node.setAttribute("data-scroll-top", String(node.scrollTop));
  }, []);

  useEffect(() => {
    const node = scrollRef.current;
    if (node === null) return;
    const captured = node.getAttribute("data-scroll-top");
    if (typeof captured === "string" && captured.length > 0) {
      const value = Number(captured);
      if (!Number.isNaN(value)) {
        node.scrollTop = value;
      }
    }
    captureScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report.reportId]);

  const handleClose = useCallback(() => {
    captureScroll();
    onClose();
  }, [captureScroll, onClose]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    },
    [handleClose],
  );

  const handleRestore = useCallback(() => {
    captureScroll();
    onRestore(report.commentId);
  }, [captureScroll, onRestore, report.commentId]);

  const isHidden = commentDto !== null && commentDto.isHidden === true;
  const authorDisplay = commentDto
    ? resolveCommentAuthorDisplay(commentDto)
    : null;
  const authorHandle = commentDto
    ? resolveCommentAuthorHandle(commentDto)
    : null;

  return (
    <aside
      role="complementary"
      aria-label={`Reported comment details: ${formatReason(report.reason)}`}
      onKeyDown={handleKeyDown}
      data-testid={`comment-report-detail-panel-${report.reportId}`}
      className={cn(
        "flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        className ?? "",
      )}
    >
      <header
        className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5 bg-muted/20"
        data-testid={`comment-report-detail-header-${report.reportId}`}
      >
        <div className="flex flex-col gap-0.5 min-w-0">
          <h2 className="text-base font-semibold text-foreground truncate">
            {formatReason(report.reason)}
          </h2>
          <p className="text-xs text-muted-foreground">
            Filed{" "}
            <span className="font-mono tabular-nums text-foreground/80">
              {formatTimestamp(report.createdAt)}
            </span>
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close detail panel"
          onClick={handleClose}
          className="size-8 shrink-0"
          data-testid={`comment-report-detail-close-${report.reportId}`}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </header>

      <div
        ref={scrollRef}
        data-testid={`comment-report-detail-scroll-${report.reportId}`}
        className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4"
      >
        {/* Live comment content */}
        {isHidden && commentDto !== null ? (
          <CommentHiddenState
            commentId={commentDto.id}
            onRestore={handleRestore}
          />
        ) : (
          <section
            className="rounded-lg border border-border bg-background p-4"
            data-testid={`comment-report-detail-live-${report.reportId}`}
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/70">
              <h3 className="text-xs font-semibold text-foreground">
                Reported comment
              </h3>
              <Badge variant="outline" className="text-xs font-normal">
                Live
              </Badge>
            </div>

            {isCommentLoading ? (
              <div
                className="mt-3 flex flex-col gap-2.5"
                data-testid={`comment-report-detail-live-loading-${report.reportId}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Skeleton className="size-6 rounded-full" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-16 w-full rounded-md" />
              </div>
            ) : commentDto !== null && authorDisplay !== null ? (
              <div className="mt-3 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand"
                      aria-hidden="true"
                    >
                      {authorDisplay.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-foreground truncate">
                      {authorDisplay}
                    </span>
                    {authorHandle && authorHandle !== `@${authorDisplay}` ? (
                      <span className="text-muted-foreground truncate">
                        {authorHandle}
                      </span>
                    ) : null}
                  </div>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground shrink-0">
                    {formatTimestamp(commentDto.createdAt)}
                  </span>
                </div>

                <div
                  className="rounded-md border border-border/70 bg-muted/30 p-3.5 text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words"
                  data-testid={`comment-report-detail-live-text-${report.reportId}`}
                >
                  {commentDto.body}
                </div>
              </div>
            ) : (
              <p
                className="mt-3 text-xs text-muted-foreground leading-relaxed"
                data-testid={`comment-report-detail-live-empty-${report.reportId}`}
              >
                {commentOutcome === "not-found"
                  ? "The reported comment no longer exists. The report details below remain authoritative."
                  : "The live comment could not be loaded. The report details below remain authoritative."}
              </p>
            )}

            {commentOutcome === "forbidden" ? (
              <p
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-warning"
                role="status"
                data-testid={`comment-report-detail-live-error-${report.reportId}`}
              >
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                Live comment is unavailable; report details remain
                authoritative.
              </p>
            ) : null}
          </section>
        )}

        {/* Report metadata */}
        <section
          className="rounded-lg border border-border bg-muted/25 p-4"
          data-testid={`comment-report-detail-snapshot-${report.reportId}`}
        >
          <h3 className="text-xs font-semibold text-foreground">
            Report context
          </h3>

          <div className="mt-2.5 flex flex-col gap-2.5 text-xs text-foreground">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Category</span>
              <span className="font-medium text-foreground">
                {formatReason(report.reason)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Submitted by</span>
              <span className="font-medium text-foreground">
                Community member
              </span>
            </div>
            {report.details ? (
              <div className="pt-1">
                <p className="rounded-md border border-border/60 bg-background px-3 py-2.5 text-xs text-foreground leading-relaxed">
                  &ldquo;{report.details}&rdquo;
                </p>
              </div>
            ) : null}
          </div>
        </section>

        {/* Resolution summary */}
        {report.status !== "open" ? (
          <section
            className="rounded-lg border border-success/30 bg-success/10 dark:bg-success/15 p-4 text-xs text-foreground"
            data-testid={`comment-report-detail-resolved-${report.reportId}`}
          >
            <p className="font-semibold text-success">
              This report has been resolved.
            </p>
            {report.updatedAt ? (
              <p className="mt-1.5 text-foreground/80">
                Last updated:{" "}
                <span className="font-mono font-medium tabular-nums text-foreground">
                  {formatTimestamp(report.updatedAt)}
                </span>
              </p>
            ) : null}
            {report.reviewedAt ? (
              <p className="mt-1 text-foreground/80">
                Reviewed at:{" "}
                <span className="font-mono font-medium tabular-nums text-foreground">
                  {formatTimestamp(report.reviewedAt)}
                </span>
              </p>
            ) : null}
            {report.reviewedByUserId ? (
              <p className="mt-1 text-foreground/80">
                Reviewed by:{" "}
                <span className="font-medium text-foreground">Moderator</span>
              </p>
            ) : null}
          </section>
        ) : null}
      </div>

      <footer
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-border px-5 py-3.5 bg-muted/20"
        data-testid={`comment-report-detail-footer-${report.reportId}`}
      >
        <p className="text-xs text-muted-foreground">
          {report.status === "open" ? (
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-medium">
              <span
                className="size-1.5 rounded-full bg-amber-500"
                aria-hidden="true"
              />
              Awaiting moderation action
            </span>
          ) : (
            <span>This report is closed.</span>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
          {report.status === "open" && onAction ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onAction("dismiss")}
                data-testid={`comment-report-detail-action-dismiss-${report.reportId}`}
              >
                Dismiss
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onAction("mark_resolved")}
                data-testid={`comment-report-detail-action-resolve-${report.reportId}`}
              >
                Resolve
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onAction("hide_comment")}
                data-testid={`comment-report-detail-action-hide-${report.reportId}`}
              >
                Hide Comment
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              data-testid={`comment-report-detail-close-footer-${report.reportId}`}
            >
              Close
            </Button>
          )}
        </div>
      </footer>
    </aside>
  );
}
