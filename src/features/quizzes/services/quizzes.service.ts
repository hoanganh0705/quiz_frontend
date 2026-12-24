import { quizAdminControllerAdminUpdate } from "@/lib/api/generated/hooks/admin-quizzes/admin-quizzes";
import { homeControllerGetBundle } from "@/lib/api/generated/hooks/home/home";
import {
  quizControllerCreateQuiz,
  quizControllerCreateQuizQuestion,
  quizControllerCreateQuizQuestions,
  quizControllerCreateQuizVersion,
  quizControllerDeleteQuiz,
  quizControllerDeleteQuizQuestion,
  quizControllerDeleteQuizVersion,
  quizControllerGetMyQuizAnalytics,
  quizControllerGetPopularQuizzes,
  quizControllerGetQuizById,
  quizControllerGetQuizVersionDetail,
  quizControllerGetRelatedQuizzes,
  quizControllerGetTrendingQuizzes,
  quizControllerListMyDraftQuizzes,
  quizControllerListMyPublishedQuizzes,
  quizControllerListMyQuizzes,
  quizControllerListQuizVersions,
  quizControllerListQuizzes,
  quizControllerPublishQuizVersion,
  quizControllerUpdateQuiz,
  quizControllerUpdateQuizQuestion,
  quizControllerUpdateQuizVersion,
} from "@/lib/api/generated/hooks/quizzes/quizzes";

import type {
  BulkCreateQuestionsDto,
  BulkQuestionsResultDto,
  CreateQuestionDto,
  QuizAuthorQuestionDto,
} from "@/features/quizzes/types/author-dtos";
import type {
  AdminUpdateQuizDto,
  CreateQuizDto,
  CreateQuizQuestionDto,
  CreateQuizQuestionsDto,
  CreateQuizVersionDto,
  HomeControllerGetBundle200,
  QuizResponseDto,
  UpdateQuizDto,
  UpdateQuizQuestionDto,
  UpdateQuizVersionDto,
} from "@/lib/api/generated/schemas";

export type QuizControllerCreateQuizResult = Awaited<
  ReturnType<typeof quizControllerCreateQuiz>
>;
export type QuizControllerUpdateQuizResult = Awaited<
  ReturnType<typeof quizControllerUpdateQuiz>
>;
export type QuizControllerDeleteQuizResult = Awaited<
  ReturnType<typeof quizControllerDeleteQuiz>
>;
export type QuizControllerListMyQuizzesResult = Awaited<
  ReturnType<typeof quizControllerListMyQuizzes>
>;
export type QuizControllerListMyDraftQuizzesResult = Awaited<
  ReturnType<typeof quizControllerListMyDraftQuizzes>
>;
export type QuizControllerListMyPublishedQuizzesResult = Awaited<
  ReturnType<typeof quizControllerListMyPublishedQuizzes>
>;
export type QuizControllerGetMyQuizAnalyticsResult = Awaited<
  ReturnType<typeof quizControllerGetMyQuizAnalytics>
>;
export type QuizControllerCreateQuizVersionResult = Awaited<
  ReturnType<typeof quizControllerCreateQuizVersion>
>;
export type QuizControllerListQuizVersionsResult = Awaited<
  ReturnType<typeof quizControllerListQuizVersions>
>;
export type QuizControllerGetQuizVersionDetailResult = Awaited<
  ReturnType<typeof quizControllerGetQuizVersionDetail>
>;
export type QuizControllerUpdateQuizVersionResult = Awaited<
  ReturnType<typeof quizControllerUpdateQuizVersion>
>;
export type QuizControllerPublishQuizVersionResult = Awaited<
  ReturnType<typeof quizControllerPublishQuizVersion>
>;
export type QuizControllerDeleteQuizVersionResult = Awaited<
  ReturnType<typeof quizControllerDeleteQuizVersion>
>;
export type QuizControllerCreateQuizQuestionResult = Awaited<
  ReturnType<typeof quizControllerCreateQuizQuestion>
>;
export type QuizControllerUpdateQuizQuestionResult = Awaited<
  ReturnType<typeof quizControllerUpdateQuizQuestion>
>;
export type QuizControllerDeleteQuizQuestionResult = Awaited<
  ReturnType<typeof quizControllerDeleteQuizQuestion>
>;
export type QuizControllerCreateQuizQuestionsResult = Awaited<
  ReturnType<typeof quizControllerCreateQuizQuestions>
>;

export interface ListMyQuizzesParams {
  cursor?: string;
  limit?: number;
}

export async function createQuiz(payload: CreateQuizDto) {
  return quizControllerCreateQuiz(payload);
}

export async function updateQuiz(quizId: string, payload: UpdateQuizDto) {
  return quizControllerUpdateQuiz(quizId, payload);
}

export async function adminUpdateQuiz(
  quizId: string,
  payload: AdminUpdateQuizDto,
) {
  return quizAdminControllerAdminUpdate(quizId, payload);
}

export async function deleteQuiz(quizId: string) {
  return quizControllerDeleteQuiz(quizId);
}

export async function getMyQuizzes(params?: ListMyQuizzesParams) {
  return quizControllerListMyQuizzes(params);
}

export async function getMyQuizzesDrafts(params?: ListMyQuizzesParams) {
  return quizControllerListMyDraftQuizzes(params);
}

export async function getMyQuizzesPublished(params?: ListMyQuizzesParams) {
  return quizControllerListMyPublishedQuizzes(params);
}

export async function getMyQuizAnalytics() {
  return quizControllerGetMyQuizAnalytics();
}

export async function createQuizVersion(
  quizId: string,
  payload: CreateQuizVersionDto,
) {
  return quizControllerCreateQuizVersion(quizId, payload);
}

export async function getQuizVersions(
  quizId: string,
  params?: ListMyQuizzesParams,
) {
  return quizControllerListQuizVersions(quizId, params);
}

export async function getQuizVersionDetail(quizId: string, versionId: string) {
  return quizControllerGetQuizVersionDetail(quizId, versionId);
}

export async function updateQuizVersion(
  quizId: string,
  versionId: string,
  payload: UpdateQuizVersionDto,
) {
  return quizControllerUpdateQuizVersion(quizId, versionId, payload);
}

export async function publishQuizVersion(quizId: string, versionId: string) {
  return quizControllerPublishQuizVersion(quizId, versionId);
}

export async function deleteQuizVersion(quizId: string, versionId: string) {
  return quizControllerDeleteQuizVersion(quizId, versionId);
}

export async function createQuizQuestion(
  quizId: string,
  versionId: string,
  payload: CreateQuizQuestionDto,
) {
  return quizControllerCreateQuizQuestion(quizId, versionId, payload);
}

export async function bulkCreateQuizQuestions(
  quizId: string,
  versionId: string,
  payload: CreateQuizQuestionsDto,
) {
  return quizControllerCreateQuizQuestions(quizId, versionId, payload);
}

export interface ListQuizzesParams {
  q?: string;
  cursor?: string;
  limit?: number;
  categoryId?: string;
  difficulty?: "easy" | "medium" | "hard";
  creatorId?: string;
  featured?: boolean;
  isHidden?: boolean;
  signal?: AbortSignal;
}

export async function listQuizzes(params?: ListQuizzesParams) {
  const forwarded: Record<string, unknown> = {};
  if (params?.q !== undefined && params.q.trim().length > 0) {
    forwarded.q = params.q.trim();
  }
  if (params?.cursor !== undefined) forwarded.cursor = params.cursor;
  if (params?.limit !== undefined) forwarded.limit = params.limit;
  if (params?.categoryId !== undefined)
    forwarded.categoryId = params.categoryId;
  if (params?.difficulty !== undefined)
    forwarded.difficulty = params.difficulty;
  if (params?.creatorId !== undefined) forwarded.creatorId = params.creatorId;
  if (params?.featured !== undefined) forwarded.featured = params.featured;
  if (params?.isHidden !== undefined) forwarded.isHidden = params.isHidden;
  return quizControllerListQuizzes(
    forwarded as Parameters<typeof quizControllerListQuizzes>[0],
    params?.signal,
  );
}

export async function getQuizzesPopular(params?: {
  limit?: number;
  categoryId?: string;
}) {
  return quizControllerGetPopularQuizzes(params);
}

export async function getQuizzesTrending(params?: {
  limit?: number;
  categoryId?: string;
}) {
  return quizControllerGetTrendingQuizzes(params);
}

export async function getQuizByIdOrSlug(
  idOrSlug: string,
): Promise<QuizResponseDto | null> {
  const envelope = await quizControllerGetQuizById(idOrSlug);
  return envelope?.data ?? null;
}

export async function getQuizzesRelated(
  idOrSlug: string,
  params?: { limit?: number },
) {
  return quizControllerGetRelatedQuizzes(idOrSlug, params);
}

export async function getQuizBySlug(slug: string) {
  return getQuizByIdOrSlug(slug);
}

export type HomeBundleData = NonNullable<HomeControllerGetBundle200["data"]>;
export type FeaturedRefreshHandle = (data: HomeBundleData | null) => void;

export async function refreshHomeBundle(): Promise<HomeBundleData | null> {
  const envelope = await homeControllerGetBundle();
  return (envelope?.data as HomeBundleData | undefined) ?? null;
}

export async function listVersionQuestions(
  quizId: string,
  versionId: string,
): Promise<{ questions: QuizAuthorQuestionDto[] }> {
  const response = await quizControllerGetQuizVersionDetail(quizId, versionId);
  const questions = response.data?.questions ?? [];

  return { questions };
}

export async function createVersionQuestion(
  quizId: string,
  versionId: string,
  payload: CreateQuestionDto,
): Promise<QuizAuthorQuestionDto> {
  const sdkPayload: CreateQuizQuestionDto = {
    position: payload.position,
    questionText: payload.questionText,
    explanation: payload.explanation ?? null,
    imageUrl: payload.imageUrl,
    ...(payload.questionType !== undefined
      ? { questionType: payload.questionType }
      : {}),
    answerOptions: payload.answerOptions.map((opt) => ({
      position: opt.position,
      value: opt.value,
      isCorrect: opt.isCorrect,
      explanation: opt.explanation ?? null,
    })),
  };

  const response = await quizControllerCreateQuizQuestion(
    quizId,
    versionId,
    sdkPayload,
  );

  const data = response.data;
  if (!data) {
    throw new Error(
      "Unexpected response shape from POST /quizzes/:id/versions/:versionId/questions",
    );
  }

  return data;
}

export async function updateVersionQuestion(
  quizId: string,
  versionId: string,
  questionId: string,
  payload: Omit<CreateQuestionDto, "position">,
): Promise<QuizAuthorQuestionDto> {
  const sdkPayload: UpdateQuizQuestionDto = {
    questionText: payload.questionText,
    explanation: payload.explanation ?? null,
    imageUrl: payload.imageUrl,
    ...(payload.questionType !== undefined
      ? { questionType: payload.questionType }
      : {}),
    answerOptions: payload.answerOptions.map((opt) => ({
      position: opt.position,
      value: opt.value,
      isCorrect: opt.isCorrect,
      explanation: opt.explanation ?? null,
    })),
  };

  const response = await quizControllerUpdateQuizQuestion(
    quizId,
    versionId,
    questionId,
    sdkPayload,
  );

  const data = response.data;
  if (!data) {
    throw new Error(
      "Unexpected response shape from PATCH /quizzes/:id/versions/:versionId/questions/:questionId",
    );
  }

  return data;
}

export async function deleteVersionQuestion(
  quizId: string,
  versionId: string,
  questionId: string,
): Promise<{ questionId: string; deleted: boolean; message: string }> {
  const response = await quizControllerDeleteQuizQuestion(
    quizId,
    versionId,
    questionId,
  );

  const data = response.data;
  if (!data) {
    throw new Error(
      "Unexpected response shape from DELETE /quizzes/:id/versions/:versionId/questions/:questionId",
    );
  }

  return data;
}

export async function bulkCreateVersionQuestions(
  quizId: string,
  versionId: string,
  payload: BulkCreateQuestionsDto,
): Promise<BulkQuestionsResultDto> {
  const sdkPayload: CreateQuizQuestionsDto = {
    questions: payload.questions.map((q) => ({
      position: q.position,
      questionText: q.questionText,
      explanation: q.explanation ?? null,
      imageUrl: q.imageUrl,
      ...(q.questionType !== undefined ? { questionType: q.questionType } : {}),
      answerOptions: q.answerOptions.map((opt) => ({
        position: opt.position,
        value: opt.value,
        isCorrect: opt.isCorrect,
        explanation: opt.explanation ?? null,
      })),
    })),
  };

  const response = await quizControllerCreateQuizQuestions(
    quizId,
    versionId,
    sdkPayload,
  );

  const data = response.data;
  if (!data) {
    throw new Error(
      "Unexpected response shape from POST /quizzes/:id/versions/:versionId/questions/bulk",
    );
  }

  const createdQuestions = data.questions ?? [];
  const results: BulkQuestionsResultDto["results"] = data.results
    ? data.results.map((r) => ({
        index: r.index,
        status: r.status,
        code: r.code ?? "",
        message: r.message ?? "",
        questionId: typeof r.questionId === "string" ? r.questionId : undefined,
      }))
    : createdQuestions.map((q, i) => ({
        index: i,
        status: 201,
        code: "",
        message: "",
        questionId: q.questionId,
      }));

  return {
    questions: createdQuestions,
    results,
  };
}
