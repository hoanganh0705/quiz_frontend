"use client";

import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { CommentReportsList } from "@/features/admin/comment-moderation/components/CommentReportsList";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

export type CommentReportsPageProps = Record<string, never>;

export function CommentReportsPage(): React.ReactElement {
  return (
    <div
      className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}
      data-testid="comment-reports-page"
    >
      <AdminPageHeader title="Comment Reports" />
      <CommentReportsList />
    </div>
  );
}
