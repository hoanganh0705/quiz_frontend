import { ApiError, customInstance, unwrapEnvelope } from "@/lib/api";
import { inspectEnvelope } from "@/lib/api/core/unwrap";
import {
  attemptControllerAbandonAttempt,
  attemptControllerCompleteAttempt,
  attemptControllerGetAttemptAnswers,
  attemptControllerGetAttemptById,
  attemptControllerGetAttemptReview,
  attemptControllerListMyAttempts,
  attemptControllerStartAttempt,
  attemptControllerSubmitAnswer,
  attemptControllerWithdrawAnswer,
} from "@/lib/api/generated/hooks/attempts/attempts";
import { quizHistoryControllerGetMyQuizHistoryStats } from "@/lib/api/generated/hooks/users/users";

import type {
  CheckMissedQuestionPayload,
  CheckMissedQuestionResponse,
  PracticeMissedQuestionsResponse,
} from "@/features/attempts/types/practice-missed.types";
import type {
  AttemptControllerListMyAttemptsParams,
  AttemptReviewResponseDto,
  AttemptSummaryResponseDto,
  CompleteAttemptResponseDto,
  StartAttemptDto,
  SubmitAnswerDto,
  UserAttemptStatsResponseDto,
} from "@/lib/api/generated/schemas";

export type AttemptControllerStartAttemptResult = Awaited<
  ReturnType<typeof attemptControllerStartAttempt>
>;
export type AttemptControllerGetAttemptByIdResult = Awaited<
  ReturnType<typeof attemptControllerGetAttemptById>
>;
export type AttemptControllerSubmitAnswerResult = Awaited<
  ReturnType<typeof attemptControllerSubmitAnswer>
>;
export type AttemptControllerGetAttemptAnswersResult = Awaited<
  ReturnType<typeof attemptControllerGetAttemptAnswers>
>;
export type AttemptControllerWithdrawAnswerResult = Awaited<
  ReturnType<typeof attemptControllerWithdrawAnswer>
>;
export type AttemptControllerAbandonAttemptResult = Awaited<
  ReturnType<typeof attemptControllerAbandonAttempt>
>;
export type AttemptControllerCompleteAttemptResult = Awaited<
  ReturnType<typeof attemptControllerCompleteAttempt>
>;
export type AttemptControllerListMyAttemptsResult = Awaited<
  ReturnType<typeof attemptControllerListMyAttempts>
>;
export type AttemptControllerGetAttemptReviewResult = Awaited<
  ReturnType<typeof attemptControllerGetAttemptReview>
>;

export type ListMyAttemptsParams = AttemptControllerListMyAttemptsParams;

export type AttemptDto = AttemptControllerGetAttemptByIdResult;

export type AttemptAnswersDto = AttemptControllerGetAttemptAnswersResult;

export type AbandonAttemptDto = AttemptControllerAbandonAttemptResult;

export type SubmitAnswerResultDto = AttemptControllerSubmitAnswerResult;

export type WithdrawAnswerResultDto = AttemptControllerWithdrawAnswerResult;

export async function startAttempt(quizId: string, payload: StartAttemptDto) {
  return attemptControllerStartAttempt(quizId, payload);
}

export async function getAttempt(attemptId: string): Promise<AttemptDto> {
  return attemptControllerGetAttemptById(attemptId);
}

export async function submitAnswer(
  attemptId: string,
  payload: SubmitAnswerDto,
): Promise<SubmitAnswerResultDto> {
  return attemptControllerSubmitAnswer(attemptId, payload);
}

export async function withdrawAnswer(
  attemptId: string,
  questionId: string,
): Promise<WithdrawAnswerResultDto> {
  return attemptControllerWithdrawAnswer(attemptId, questionId);
}

export async function abandonAttempt(
  attemptId: string,
): Promise<AbandonAttemptDto> {
  return attemptControllerAbandonAttempt(attemptId);
}

export async function completeAttempt(
  attemptId: string,
): Promise<CompleteAttemptResponseDto> {
  const wire = await attemptControllerCompleteAttempt(attemptId);
  return unwrapEnvelope<CompleteAttemptResponseDto>(
    wire as { data?: CompleteAttemptResponseDto },
    "Complete-attempt response envelope was missing the data field",
  );
}

export async function listMyAttempts(params?: ListMyAttemptsParams) {
  return attemptControllerListMyAttempts(params);
}

export async function getMyQuizHistoryStats(): Promise<UserAttemptStatsResponseDto | null> {
  const response = await quizHistoryControllerGetMyQuizHistoryStats();
  const wrapped = response as unknown as {
    data?: UserAttemptStatsResponseDto;
  } & UserAttemptStatsResponseDto;
  return wrapped?.data ?? (wrapped?.totalAttempts !== undefined ? wrapped : null);
}

export async function getAttemptReview(attemptId: string) {
  return attemptControllerGetAttemptReview(attemptId);
}

export async function getAttemptAnswers(
  attemptId: string,
): Promise<AttemptAnswersDto> {
  return attemptControllerGetAttemptAnswers(attemptId);
}

export async function getActiveAttempt(
  quizId: string,
): Promise<AttemptSummaryResponseDto | null> {
  try {
    const wire = await attemptControllerListMyAttempts({
      quizId,
      status: "started",
      limit: 1,
    });
    const unwrapped = inspectEnvelope<
      AttemptSummaryResponseDto[] | { items?: AttemptSummaryResponseDto[] }
    >(wire);
    let items: AttemptSummaryResponseDto[] = [];
    if (unwrapped.kind === "envelope" && unwrapped.value) {
      if (Array.isArray(unwrapped.value)) {
        items = unwrapped.value;
      } else if (Array.isArray(unwrapped.value.items)) {
        items = unwrapped.value.items;
      }
    } else if (
      unwrapped.kind === "passthrough" &&
      unwrapped.value &&
      typeof unwrapped.value === "object" &&
      "items" in unwrapped.value &&
      Array.isArray((unwrapped.value as { items?: unknown }).items)
    ) {
      items = (unwrapped.value as { items: AttemptSummaryResponseDto[] }).items;
    }
    return items[0] ?? null;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function getAttemptResult(
  attemptId: string,
): Promise<AttemptReviewResponseDto | null> {
  try {
    const wire = await attemptControllerGetAttemptReview(attemptId);
    const unwrapped = inspectEnvelope<AttemptReviewResponseDto>(wire);
    return unwrapped.kind === "envelope" ? (unwrapped.value ?? null) : null;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function getAttemptMissedQuestions(
  attemptId: string,
): Promise<PracticeMissedQuestionsResponse> {
  const response = await customInstance.request<{
    data?: PracticeMissedQuestionsResponse;
  }>({
    method: "GET",
    url: `/api/v1/attempts/${encodeURIComponent(attemptId)}/missed-questions`,
  });
  return unwrapEnvelope(
    response.data,
    "Missed questions response envelope was missing the data field",
  );
}

export async function checkAttemptMissedQuestion(
  attemptId: string,
  payload: CheckMissedQuestionPayload,
): Promise<CheckMissedQuestionResponse> {
  const response = await customInstance.request<{
    data?: CheckMissedQuestionResponse;
  }>({
    method: "POST",
    url: `/api/v1/attempts/${encodeURIComponent(attemptId)}/missed-questions/check`,
    data: payload,
  });
  return unwrapEnvelope(
    response.data,
    "Check missed question response envelope was missing the data field",
  );
}
