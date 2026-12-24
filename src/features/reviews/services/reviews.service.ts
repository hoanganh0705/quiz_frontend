import { ApiError } from "@/lib/api";
import { orvalCustomInstance } from "@/lib/api/core/custom-instance";
import { inspectEnvelope } from "@/lib/api/core/unwrap";
import {
  quizReviewControllerCreateReview,
  quizReviewControllerDeleteReview,
  quizReviewControllerListReviews,
  quizReviewControllerUpdateReview,
} from "@/lib/api/generated/hooks/quizzes/quizzes";
import {
  reviewControllerGetReviewById,
  reviewControllerMarkReviewHelpful,
  reviewControllerRemoveHelpfulVote,
} from "@/lib/api/generated/hooks/reviews/reviews";
import {
  userReviewControllerGetMyReviewForQuiz,
  userReviewControllerListMyReportedReviews,
} from "@/lib/api/generated/hooks/users/users";

import type {
  CreateReviewDto,
  HelpfulReviewDto,
  ReportedReviewItemDto,
  ReviewDetailResponseDto,
  UpdateReviewDto,
  UserReviewControllerListMyReportedReviewsParams,
} from "@/lib/api/generated/schemas";

export type ReviewControllerGetReviewByIdResult = Awaited<
  ReturnType<typeof reviewControllerGetReviewById>
>;

export interface ListReviewsParams {
  cursor?: string;
  limit?: number;
}

export async function listQuizReviews(
  quizId: string,
  params?: ListReviewsParams,
) {
  return quizReviewControllerListReviews(quizId, params);
}

export async function createReview(quizId: string, payload: CreateReviewDto) {
  return quizReviewControllerCreateReview(quizId, payload);
}

export async function updateReview(quizId: string, payload: UpdateReviewDto) {
  return quizReviewControllerUpdateReview(quizId, payload);
}

export async function deleteReview(quizId: string) {
  return quizReviewControllerDeleteReview(quizId);
}

export async function getMyQuizReview(
  quizId: string,
): Promise<ReviewDetailResponseDto | null> {
  try {
    const result = await userReviewControllerGetMyReviewForQuiz(quizId);
    const unwrapped = inspectEnvelope<ReviewDetailResponseDto>(result);
    return unwrapped.kind === "envelope" ? (unwrapped.value ?? null) : null;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function markReviewHelpful(
  reviewId: string,
  payload: HelpfulReviewDto,
) {
  return reviewControllerMarkReviewHelpful(reviewId, payload);
}

export async function unmarkReviewHelpful(reviewId: string) {
  return reviewControllerRemoveHelpfulVote(reviewId);
}

export async function getReviewById(reviewId: string) {
  return reviewControllerGetReviewById(reviewId);
}

export type ReviewReportReason =
  | "spam"
  | "harassment"
  | "inappropriate_content"
  | "misinformation"
  | "other";

export interface ReportReviewPayload {
  reason: ReviewReportReason;
  details?: string | null;
  idempotencyKey?: string;
}

export interface ReportReviewResponse {
  data?: {
    reportId?: string;
    message?: string;
  };
}

export async function reportReview(
  reviewId: string,
  payload: ReportReviewPayload,
): Promise<ReportReviewResponse> {
  return orvalCustomInstance<ReportReviewResponse>({
    url: `/api/v1/reviews/${reviewId}/report`,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    data: payload,
  });
}

export async function listReviews(quizId: string, params?: { limit?: number }) {
  return listQuizReviews(quizId, params as ListReviewsParams | undefined);
}

export async function listMyReportedReviews(
  params?: UserReviewControllerListMyReportedReviewsParams,
): Promise<ReportedReviewItemDto[]> {
  const response = await userReviewControllerListMyReportedReviews(params);
  const raw = response?.data;
  if (!Array.isArray(raw)) {
    return [];
  }
  const first = raw[0] as unknown as
    | { items?: ReportedReviewItemDto[] }
    | undefined;
  if (first && Array.isArray(first.items)) {
    return first.items;
  }
  return raw as unknown as ReportedReviewItemDto[];
}
