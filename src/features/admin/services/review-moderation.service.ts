import {
  adminReviewControllerListPlatformReports,
  adminReviewControllerUpdateReportStatus,
} from "@/lib/api/generated/hooks/reviews/reviews";

import type {
  AdminReviewControllerListPlatformReportsStatus,
  PlatformReportItemDto,
  UpdateReportStatusDto,
} from "@/lib/api/generated/schemas";

export type AdminReportDto = PlatformReportItemDto;

export type ReportActionDto = UpdateReportStatusDto;

export interface ListReviewReportsParams {
  cursor?: string;
  limit?: number;
  status?: AdminReviewControllerListPlatformReportsStatus;
}

export interface ReviewReportsPage {
  items: AdminReportDto[];
  hasNextPage: boolean;
  nextCursor: string | null;
}

export async function listReviewReports(
  params: ListReviewReportsParams = {},
): Promise<ReviewReportsPage> {
  const wrapped = await adminReviewControllerListPlatformReports(params);
  const items = (wrapped.data as unknown as AdminReportDto[]) ?? [];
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

export async function patchReviewReport(
  reportId: string,
  action: ReportActionDto,
): Promise<AdminReportDto> {
  // REVIEW_REPORT_ALREADY_RESOLVED
  const wrapped = await adminReviewControllerUpdateReportStatus(
    reportId,
    action,
  );
  return wrapped.data as unknown as AdminReportDto;
}
