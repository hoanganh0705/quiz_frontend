import type {
  attemptControllerAbandonAttempt,
  attemptControllerCompleteAttempt,
  attemptControllerGetAttemptAnswers,
  attemptControllerGetAttemptById,
  attemptControllerListMyAttempts,
  attemptControllerStartAttempt,
  attemptControllerSubmitAnswer,
  attemptControllerWithdrawAnswer,
} from "@/lib/api/generated/hooks/attempts/attempts";

export type {
  AttemptResponseDto,
  StartAttemptDto,
  SubmitAnswerDto,
  SubmitAnswerResponseDto,
  CompleteAttemptResponseDto,
  AbandonAttemptResponseDto,
  AttemptSummaryResponseDto,
  AttemptAnswerItemDto,
  AttemptAnswersResponseDto,
  QuizQuestionPlayerDto,
  QuizAnswerOptionPlayerDto,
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
export type AttemptControllerAbandonAttemptResult = Awaited<
  ReturnType<typeof attemptControllerAbandonAttempt>
>;
export type AttemptControllerCompleteAttemptResult = Awaited<
  ReturnType<typeof attemptControllerCompleteAttempt>
>;
export type AttemptControllerListMyAttemptsResult = Awaited<
  ReturnType<typeof attemptControllerListMyAttempts>
>;
export type AttemptControllerGetAttemptAnswersResult = Awaited<
  ReturnType<typeof attemptControllerGetAttemptAnswers>
>;
export type AttemptControllerWithdrawAnswerResult = Awaited<
  ReturnType<typeof attemptControllerWithdrawAnswer>
>;

export type {
  AttemptRunnerStatus,
  AttemptQuestionKind,
  AnswerSelection,
  AttemptMutationOutcome,
  SubmittedAnswersMap,
  RunnerQuestion,
  RunnerAnswerOption,
  ActiveAttemptView,
  AttemptHydrationView,
  VerifiedSubmitAnswerPayload,
} from "./attempt-runner.types";

export {
  statusFromAttempt,
  statusFromAttemptSummary,
} from "./attempt-runner.types";

export type {
  AttemptResultDto,
  AttemptQuestionScoreDto,
  AttemptScoreSummaryDto,
} from "./attempt-result.types";
export { scoreSummaryFromResult } from "./attempt-result.types";

export type {
  AttemptHistoryStatusFilter,
  AttemptHistoryDateRange,
  AttemptHistoryFilters,
  AttemptHistoryPage,
  AttemptHistoryRow,
} from "./attempt-history.types";
export { serializeAttemptHistoryFilters } from "./attempt-history.types";
