import { unwrapEnvelope } from "@/lib/api";
import {
  hideComment as hideCommentApi,
  listReports,
  restoreComment as restoreCommentApi,
  reviewReport,
} from "@/lib/api/generated/hooks/comments/comments";

import type { ReportDto, ReviewReportDto } from "@/lib/api/generated/schemas";

export type HideCommentResult = Awaited<ReturnType<typeof hideCommentApi>>;
export type ListReportsResult = Awaited<ReturnType<typeof listReports>>;
export type RestoreCommentResult = Awaited<ReturnType<typeof restoreCommentApi>>;

export type CommentReportDto = ReportDto;
export type ReportActionDto = ReviewReportDto;

export interface ListCommentReportsParams {
  cursor?: string;
  limit?: number;
  status?: "open" | "reviewed" | "dismissed" | "actioned";
}

export interface CommentReportsPage {
  items: CommentReportDto[];
  hasNextPage: boolean;
  nextCursor: string | null;
}

export async function listCommentReports(
  params: ListCommentReportsParams = {},
): Promise<CommentReportsPage> {
  const wrapped = await listReports(params);
  const items = (wrapped.data as unknown as CommentReportDto[]) ?? [];
  const pagination = (
    wrapped as unknown as {
      meta?: {
        pagination?: { hasNextPage?: boolean; nextCursor?: string | null };
      };
    }
  ).meta?.pagination;
  const hasNextPage = pagination?.hasNextPage ?? false;
  const nextCursor = pagination?.nextCursor ?? null;
  return { items, hasNextPage, nextCursor };
}

export async function patchCommentReport(
  reportId: string,
  action: ReportActionDto,
): Promise<CommentReportDto> {
  const wrapped = await reviewReport(reportId, action);
  const inner = wrapped.data as unknown as { data?: CommentReportDto };
  return (inner.data ?? (wrapped.data as CommentReportDto)) as CommentReportDto;
}

export async function hideComment(
  commentId: string,
): Promise<HideCommentResult["data"]> {
  const wrapped = await hideCommentApi(commentId);
  return unwrapEnvelope(wrapped, "Hide comment response missing data envelope");
}

export async function restoreComment(
  commentId: string,
): Promise<RestoreCommentResult["data"]> {
  const wrapped = await restoreCommentApi(commentId);
  return unwrapEnvelope(
    wrapped,
    "Restore comment response missing data envelope",
  );
}
