"use client";

import { useCallback, useMemo, useState } from "react";

import { getQueryClient } from "@/providers/QueryProvider";

import { CommentReportActionConfirmDialog } from "@/features/admin/comment-moderation/components/CommentReportActionConfirmDialog";
import { CommentReportDetailPanel } from "@/features/admin/comment-moderation/components/CommentReportDetailPanel";
import { CommentReportItem } from "@/features/admin/comment-moderation/components/CommentReportItem";
import {
  CommentReportEmptyState,
  CommentReportSkeleton,
} from "@/features/admin/comment-moderation/components/CommentReportStates";
import { RestoreCommentDialog } from "@/features/admin/comment-moderation/components/CommentVisibilityDialogs";
import { commentIdKey } from "@/features/admin/comment-moderation/hooks/commentIdKeys";
import {
  useCommentReports,
  type CommentReportsShow,
} from "@/features/admin/comment-moderation/hooks/useCommentReports";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { ModerationReportsShell } from "@/features/admin/components/ModerationReportsShell";

import type { CommentDto } from "@/lib/api/generated/schemas";
import type { CommentReportConsumerAction } from "@/features/admin/comment-moderation/action-enum";
import type { CommentReportDto } from "@/features/admin/comment-moderation/admin-comment-report-types";

function readCommentAuthorId(value: unknown): string | null {
  if (value === null || typeof value !== "object") return null;
  const unwrapped =
    "data" in value && (value as { data: unknown }).data !== undefined
      ? (value as { data: unknown }).data
      : value;
  if (unwrapped === null || typeof unwrapped !== "object") return null;
  const candidate = unwrapped as Partial<CommentDto>;
  return typeof candidate.authorId === "string" && candidate.authorId.length > 0
    ? candidate.authorId
    : null;
}

export interface CommentReportsListProps {
  initialShow?: CommentReportsShow;
  enabled?: boolean;
  className?: string;
}

export function CommentReportsList({
  enabled = true,
  className,
}: CommentReportsListProps): React.ReactElement {
  const {
    items,
    isLoading,
    isLoadingMore,
    hasMore,
    loadMore,
    error,
    refresh,
    show,
    setShow,
  } = useCommentReports({ enabled });

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] =
    useState<CommentReportConsumerAction | null>(null);
  const [restoreTargetId, setRestoreTargetId] = useState<string | null>(null);

  const [prevShow, setPrevShow] = useState(show);
  if (prevShow !== show) {
    setPrevShow(show);
    setSelectedReportId(null);
    setPendingAction(null);
  }

  const selectedReport = useMemo<CommentReportDto | null>(() => {
    if (selectedReportId === null) return null;
    return items.find((item) => item.reportId === selectedReportId) ?? null;
  }, [items, selectedReportId]);

  const handleSelect = useCallback((report: CommentReportDto) => {
    setSelectedReportId((current) =>
      current === report.reportId ? null : report.reportId,
    );
  }, []);

  const handleAction = useCallback(
    (action: CommentReportConsumerAction, report: CommentReportDto) => {
      setSelectedReportId(report.reportId);
      setPendingAction(action);
    },
    [],
  );

  const handleDetailAction = useCallback(
    (action: CommentReportConsumerAction) => {
      setPendingAction(action);
    },
    [],
  );

  const handleDialogClose = useCallback(() => {
    setPendingAction(null);
  }, []);

  const handleRestore = useCallback((commentId: string) => {
    setRestoreTargetId(commentId);
  }, []);

  const handleRestoreClose = useCallback(() => {
    setRestoreTargetId(null);
  }, []);

  const authorIdByReportId = useMemo(() => {
    const map = new Map<string, string | null>();
    let qc: ReturnType<typeof getQueryClient> | null = null;
    try {
      qc = getQueryClient();
    } catch {
      // Query client unavailable in isolated test render
    }
    for (const item of items) {
      const rawKey = commentIdKey(item.commentId);
      const qcData = qc
        ? (qc.getQueryData(rawKey) as { authorId?: string | null } | undefined)
        : undefined;
      map.set(item.reportId, readCommentAuthorId(qcData));
    }
    return map;
  }, [items]);

  const listContent = isLoading ? (
    <CommentReportSkeleton rows={4} />
  ) : error !== null ? (
    <AdminErrorState
      error={error}
      title="Could not load comment reports"
      message="The moderation queue did not respond. Retry to reload the feed."
      retryText="Retry"
      onRetry={() => {
        void refresh();
      }}
      data-testid="comment-reports-list-error"
    />
  ) : items.length === 0 ? (
    <CommentReportEmptyState
      filter={show}
      onShowResolved={
        show === "pending" ? () => setShow("resolved") : undefined
      }
    />
  ) : (
    <div
      role="list"
      aria-label={`Comment reports (${show})`}
      className="flex flex-col gap-2.5"
      data-testid={`comment-reports-list-${show}`}
    >
      {items.map((report) => (
        <CommentReportItem
          key={report.reportId}
          report={report}
          commentAuthorId={authorIdByReportId.get(report.reportId) ?? null}
          onSelect={handleSelect}
          onAction={handleAction}
          selected={selectedReportId === report.reportId}
        />
      ))}
    </div>
  );

  return (
    <ModerationReportsShell
      testIdPrefix="comment-reports-list"
      sidePanelTestIdPrefix="comment-reports-side-panel"
      filterAriaLabel="Filter comment reports"
      show={show}
      onShowChange={setShow}
      itemCount={items.length}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      hasMore={hasMore}
      hasError={error !== null}
      onRefresh={() => void refresh()}
      onLoadMore={() => void loadMore()}
      selectedReportId={selectedReport?.reportId ?? null}
      detailPanel={
        selectedReport !== null ? (
          <CommentReportDetailPanel
            report={selectedReport}
            onClose={() => setSelectedReportId(null)}
            onRestore={handleRestore}
            onAction={handleDetailAction}
          />
        ) : null
      }
      emptyDetailDescription="Select a report from the moderation queue to inspect the reported comment, review context, and take action."
      listContent={listContent}
      refreshAriaLabel="Refresh queue"
      className={className}
    >
      <CommentReportActionConfirmDialog
        open={pendingAction !== null}
        report={selectedReport}
        action={pendingAction}
        onClose={handleDialogClose}
      />

      <RestoreCommentDialog
        open={restoreTargetId !== null}
        commentId={restoreTargetId}
        onClose={handleRestoreClose}
      />
    </ModerationReportsShell>
  );
}
