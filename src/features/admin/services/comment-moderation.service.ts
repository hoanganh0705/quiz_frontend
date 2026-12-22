import { getComments, unwrapEnvelope } from "@/lib/api";

import type {
  HideCommentResult,
  ListReportsResult,
  RestoreCommentResult,
} from "@/lib/api/generated/comments/comments";
import type { ReportDto, ReviewReportDto } from "@/lib/api/generated/schemas";

export type { HideCommentResult, ListReportsResult, RestoreCommentResult };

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
  const sdk = getComments();
  const wrapped = await sdk.listReports(params);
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
  const sdk = getComments();
  const wrapped = await sdk.reviewReport(reportId, action);
  const inner = wrapped.data as unknown as { data?: CommentReportDto };
  return (inner.data ?? (wrapped.data as CommentReportDto)) as CommentReportDto;
}

export async function hideComment(
  commentId: string,
): Promise<HideCommentResult["data"]> {
  const sdk = getComments();
  const wrapped = await sdk.hideComment(commentId);
  return unwrapEnvelope(wrapped, "Hide comment response missing data envelope");
}

export async function restoreComment(
  commentId: string,
): Promise<RestoreCommentResult["data"]> {
  const sdk = getComments();
  const wrapped = await sdk.restoreComment(commentId);
  return unwrapEnvelope(
    wrapped,
    "Restore comment response missing data envelope",
  );
}
