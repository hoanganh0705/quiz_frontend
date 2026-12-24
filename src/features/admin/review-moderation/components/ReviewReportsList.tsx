"use client";

import { useCallback, useMemo, useState } from "react";

import { Inbox } from "lucide-react";

import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { ModerationReportsShell } from "@/features/admin/components/ModerationReportsShell";
import { ReviewReportActionConfirmDialog } from "@/features/admin/review-moderation/components/ReviewReportActionConfirmDialog";
import { ReviewReportDetailPanel } from "@/features/admin/review-moderation/components/ReviewReportDetailPanel";
import { ReviewReportItem } from "@/features/admin/review-moderation/components/ReviewReportItem";
import { ReviewReportSkeleton } from "@/features/admin/review-moderation/components/ReviewReportSkeleton";
import {
  useReviewReports,
  type ReviewReportsShow,
} from "@/features/admin/review-moderation/hooks/useReviewReports";

import { EmptyState } from "@/components/ui/EmptyState";

import type { ApiError } from "@/lib/api/core/ApiError";
import type { ReportConsumerAction } from "@/features/admin/review-moderation/action-enum";
import type { AdminReportDto } from "@/features/admin/review-moderation/admin-report-types";

function getReviewReportErrorCopy(error: ApiError): {
  title?: string;
  message?: string;
} {
  const code: string = error.code;
  if (code === "GLOBAL_FORBIDDEN" || code === "PERMISSION_DENIED") {
    return {
      title: "Permission denied",
      message:
        "Your account no longer has permission to read review reports. Refresh the page or contact an administrator.",
    };
  }
  if (code === "REVIEW_NOT_FOUND" || code === "GLOBAL_NOT_FOUND") {
    return {
      title: "Reports not available",
      message:
        "The review-report endpoint is unavailable. Refresh the page and try again.",
    };
  }
  return {};
}

export interface ReviewReportsListProps {
  enabled?: boolean;
  className?: string;
}

export function ReviewReportsList({
  enabled = true,
  className,
}: ReviewReportsListProps): React.ReactElement {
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
  } = useReviewReports({ enabled });

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] =
    useState<ReportConsumerAction | null>(null);

  const selectedReport = useMemo<AdminReportDto | null>(() => {
    if (selectedReportId === null) return null;
    return items.find((item) => item.reportId === selectedReportId) ?? null;
  }, [items, selectedReportId]);

  const handleSelect = useCallback((report: AdminReportDto) => {
    setSelectedReportId((current) =>
      current === report.reportId ? null : report.reportId,
    );
  }, []);

  const handleAction = useCallback(
    (action: ReportConsumerAction, report: AdminReportDto) => {
      setSelectedReportId(report.reportId);
      setPendingAction(action);
    },
    [],
  );

  const handleDialogClose = useCallback(() => {
    setPendingAction(null);
  }, []);

  const handleShowChange = useCallback(
    (next: ReviewReportsShow) => {
      setSelectedReportId(null);
      setPendingAction(null);
      setShow(next);
    },
    [setShow],
  );

  const listContent = isLoading ? (
    <ReviewReportSkeleton rows={4} />
  ) : error !== null ? (
    (() => {
      const copy = getReviewReportErrorCopy(error);
      return (
        <AdminErrorState
          error={error}
          title={copy.title}
          message={copy.message}
          onRetry={() => {
            void refresh();
          }}
          data-testid="review-report-error-state"
        />
      );
    })()
  ) : items.length === 0 ? (
    <div
      data-testid={`review-report-empty-state-${show}`}
      className="flex flex-1 items-center justify-center"
    >
      <EmptyState
        icon={Inbox}
        title={
          show === "pending" ? "No pending reports" : "No resolved reports"
        }
        description={
          show === "pending"
            ? "No reports are awaiting moderation right now. New reports will appear here as they are filed."
            : "No reports match the resolved filter. Try the pending tab to see what is awaiting moderation."
        }
        className="w-full border-0 bg-transparent py-8"
        actions={
          show === "pending"
            ? [
                {
                  label: "View resolved reports",
                  onClick: () => handleShowChange("resolved"),
                },
              ]
            : undefined
        }
      />
    </div>
  ) : (
    <div
      role="list"
      aria-label={`Review reports (${show})`}
      className="flex flex-col gap-2.5"
      data-testid={`review-report-list-${show}`}
    >
      {items.map((report) => (
        <ReviewReportItem
          key={report.reportId}
          report={report}
          onSelect={handleSelect}
          onAction={handleAction}
          selected={selectedReportId === report.reportId}
        />
      ))}
    </div>
  );

  return (
    <ModerationReportsShell
      testIdPrefix="review-reports-list"
      sidePanelTestIdPrefix="review-reports-side-panel"
      filterAriaLabel="Filter review reports"
      show={show}
      onShowChange={handleShowChange}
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
          <ReviewReportDetailPanel
            report={selectedReport}
            onClose={() => setSelectedReportId(null)}
            onAction={handleAction}
          />
        ) : null
      }
      emptyDetailDescription="Select a review report from the queue on the left to inspect the offending review, view author details, and execute moderation actions."
      listContent={listContent}
      countLabel={`${items.length} report${items.length === 1 ? "" : "s"}`}
      refreshAriaLabel="Refresh reports list"
      className={className}
    >
      <ReviewReportActionConfirmDialog
        open={pendingAction !== null}
        report={selectedReport}
        action={pendingAction}
        onClose={handleDialogClose}
      />
    </ModerationReportsShell>
  );
}
