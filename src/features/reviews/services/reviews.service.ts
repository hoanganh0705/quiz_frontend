import { ApiError, getQuizzes, getReviews, getUsers } from "@/lib/api";
import { orvalCustomInstance } from "@/lib/api/core/custom-instance";
import { inspectEnvelope } from "@/lib/api/core/unwrap";

import type {
  CreateReviewDto,
  UpdateReviewDto,
  HelpfulReviewDto,
  ReportedReviewItemDto,
  ReviewDetailResponseDto,
  UserReviewControllerListMyReportedReviewsParams,
} from "@/lib/api/generated/schemas";

export type {
  QuizReviewControllerCreateReviewResult,
  QuizReviewControllerListReviewsResult,
  QuizReviewControllerUpdateReviewResult,
  QuizReviewControllerDeleteReviewResult,
} from "@/lib/api/generated/quizzes/quizzes";

export type {
  ReviewControllerMarkReviewHelpfulResult,
  ReviewControllerRemoveHelpfulVoteResult,
  ReviewControllerGetReviewByIdResult,
} from "@/lib/api/generated/reviews/reviews";

export type { UserReviewControllerGetMyReviewForQuizResult } from "@/lib/api/generated/users/users";

export interface ListReviewsParams {
  cursor?: string;
  limit?: number;
}

export async function listQuizReviews(
  quizId: string,
  params?: ListReviewsParams,
) {
  const sdk = getQuizzes();
  return sdk.quizReviewControllerListReviews(quizId, params);
}

export async function createReview(quizId: string, payload: CreateReviewDto) {
  const sdk = getQuizzes();
  return sdk.quizReviewControllerCreateReview(quizId, payload);
}

export async function updateReview(quizId: string, payload: UpdateReviewDto) {
  const sdk = getQuizzes();
  return sdk.quizReviewControllerUpdateReview(quizId, payload);
}

export async function deleteReview(quizId: string) {
  const sdk = getQuizzes();
  return sdk.quizReviewControllerDeleteReview(quizId);
}

export async function getMyQuizReview(
  quizId: string,
): Promise<ReviewDetailResponseDto | null> {
  const sdk = getUsers();
  try {
    const result = await sdk.userReviewControllerGetMyReviewForQuiz(quizId);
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
  const sdk = getReviews();
  return sdk.reviewControllerMarkReviewHelpful(reviewId, payload);
}

export async function unmarkReviewHelpful(reviewId: string) {
  const sdk = getReviews();
  return sdk.reviewControllerRemoveHelpfulVote(reviewId);
}

export async function getReviewById(reviewId: string) {
  const sdk = getReviews();
  return sdk.reviewControllerGetReviewById(reviewId);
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
  const sdk = getUsers();
  const response = await sdk.userReviewControllerListMyReportedReviews(params);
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
