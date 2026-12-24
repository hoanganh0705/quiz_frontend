import { ApiError, isApiError } from "@/lib/api";
import {
  dailyChallengeControllerGetHistory,
  dailyChallengeControllerGetToday,
  dailyChallengeControllerSubmitAnswer,
} from "@/lib/api/generated/hooks/daily-challenge/daily-challenge";

import type { DailyChallengeAnswerDto } from "@/lib/api/generated/schemas/dailyChallengeAnswerDto";
import type { DailyChallengeHistoryItemDto } from "@/lib/api/generated/schemas/dailyChallengeHistoryItemDto";
import type {
  DailyChallengeAnswerResponseView,
  DailyChallengeCategoryBreakdownItemView,
  DailyChallengeCategoryBreakdownResult,
  DailyChallengeHistoryItemView,
  DailyChallengeHistoryPage,
  DailyChallengeResult,
  DailyChallengeStreakFreezeView,
  DailyChallengeView,
  GetDailyChallengeHistoryParams,
  SubmitDailyChallengeAnswerParams,
} from "../types/dto";

function toErrorResult(error: unknown): { kind: "error"; error: ApiError } {
  if (isApiError(error)) {
    return { kind: "error", error };
  }
  throw error;
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function toStringOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return null;
}

function toMilestoneOrNull(value: unknown): 3 | 7 | 14 | null {
  if (value === 3 || value === 7 || value === 14) return value;
  return null;
}

function toStreakFreezeView(
  raw: unknown,
): DailyChallengeStreakFreezeView | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const count = toNumberOrNull(obj.count);
  const maxCount = toNumberOrNull(obj.maxCount);
  if (count === null || maxCount === null) return null;

  const frozenDates = Array.isArray(obj.frozenDates)
    ? obj.frozenDates.filter((d): d is string => typeof d === "string")
    : [];

  return {
    count,
    maxCount,
    milestones: [3, 7, 14] as const,
    nextMilestone: toMilestoneOrNull(obj.nextMilestone),
    justEarnedMilestone: toMilestoneOrNull(obj.justEarnedMilestone),
    freezeAppliedForDate: toStringOrNull(obj.freezeAppliedForDate),
    frozenDates,
  };
}

function toTodayView(
  dto:
    | NonNullable<
        Awaited<ReturnType<typeof dailyChallengeControllerGetToday>>["data"]
      >
    | undefined,
): DailyChallengeView | null {
  if (!dto) return null;
  const difficulty = (dto.difficulty ?? "medium") as "easy" | "medium" | "hard";
  return {
    id: dto.quizId,
    date: dto.date,
    quizId: dto.quizId,
    quizTitle: dto.quizTitle ?? "",
    slug: dto.slug ?? "",
    difficulty,
    category:
      (dto as { categoryName?: string | null }).categoryName ||
      difficulty.charAt(0).toUpperCase() + difficulty.slice(1),
    totalQuestions: dto.questionCount,
    rewardXp: dto.rewardXp,
    perCorrectXp:
      toNumberOrNull((dto as { perCorrectXp?: unknown }).perCorrectXp) ?? 20,
    xpEarned: toNumberOrNull((dto as { xpEarned?: unknown }).xpEarned),
    expiresAt: dto.expiresAt,
    status: dto.status,
    scorePercent: toNumberOrNull(dto.scorePercent),
    rank: toNumberOrNull(dto.rank),
    streak: toNumberOrNull(dto.streak),
    streakFreeze: toStreakFreezeView(
      (dto as { streakFreeze?: unknown }).streakFreeze,
    ),
  };
}

function toHistoryItemView(
  dto: DailyChallengeHistoryItemDto | undefined,
): DailyChallengeHistoryItemView | null {
  if (!dto) return null;
  const difficulty = (dto.difficulty ?? "medium") as "easy" | "medium" | "hard";
  return {
    id: `${dto.date}-${dto.quizId}`,
    date: dto.date,
    quizId: dto.quizId,
    quizTitle: dto.quizTitle ?? "Untitled quiz",
    slug: dto.slug ?? "",
    difficulty,
    category: difficulty,
    score: dto.score,
    rank: dto.rank,
    isTopTen: dto.rank > 0 && dto.rank <= 10,
  };
}

export async function getDailyChallengeToday(): Promise<
  DailyChallengeResult<DailyChallengeView>
> {
  try {
    const envelope = await dailyChallengeControllerGetToday();
    const view = toTodayView(envelope?.data);
    if (!view) {
      return {
        kind: "error",
        error: ApiError.fromInput({
          status: 500,
          code: "GLOBAL_INTERNAL_ERROR",
          message: "Daily challenge today payload missing",
        }),
      };
    }
    return { kind: "ok", data: view };
  } catch (error) {
    return toErrorResult(error);
  }
}

export async function getDailyChallengeHistoryPage(
  params: GetDailyChallengeHistoryParams,
): Promise<DailyChallengeResult<DailyChallengeHistoryPage>> {
  try {
    const response = await dailyChallengeControllerGetHistory({
      ...(params.cursor ? { cursor: params.cursor } : {}),
      limit: params.limit,
    });
    const rawItems = (response?.data ?? []) as DailyChallengeHistoryItemDto[];
    const items = rawItems
      .map((dto) => toHistoryItemView(dto))
      .filter((item): item is DailyChallengeHistoryItemView => item !== null);
    const pagination = response?.meta?.pagination;

    return {
      kind: "ok",
      data: {
        items,
        nextCursor: toStringOrNull(pagination?.nextCursor),
        hasNextPage: pagination?.hasNextPage ?? false,
        limit: pagination?.limit ?? params.limit ?? 5,
      },
    };
  } catch (error) {
    return toErrorResult(error);
  }
}

export async function submitDailyChallengeAnswer(
  payload: SubmitDailyChallengeAnswerParams,
): Promise<DailyChallengeResult<DailyChallengeAnswerResponseView>> {
  try {
    const body: DailyChallengeAnswerDto = {
      questionIndex: payload.questionIndex,
      ...(payload.selectedOptionId !== null
        ? { selectedOptionId: payload.selectedOptionId }
        : {}),
    };
    const response = await dailyChallengeControllerSubmitAnswer(body);
    const dto = response?.data;
    if (!dto) {
      return {
        kind: "error",
        error: ApiError.fromInput({
          status: 500,
          code: "GLOBAL_INTERNAL_ERROR",
          message: "Daily challenge answer payload missing",
        }),
      };
    }
    return {
      kind: "ok",
      data: {
        correct: dto.correct,
        nextQuestionIndex: dto.nextQuestionIndex,
        totalQuestions: dto.totalQuestions,
        completed: dto.completed,
        scorePercent: toNumberOrNull(dto.scorePercent),
        xpEarned: toNumberOrNull((dto as { xpEarned?: unknown }).xpEarned),
        perCorrectXp:
          toNumberOrNull((dto as { perCorrectXp?: unknown }).perCorrectXp) ??
          20,
        explanation: dto.explanation ?? null,
        selectedOptionExplanation: dto.selectedOptionExplanation ?? null,
        correctOptionExplanation: dto.correctOptionExplanation ?? null,
        streakFreeze: toStreakFreezeView(
          (dto as { streakFreeze?: unknown }).streakFreeze,
        ),
      },
    };
  } catch (error) {
    return toErrorResult(error);
  }
}

export type {
  DailyChallengeAnswerResponseView,
  DailyChallengeCategoryBreakdownItemView,
  DailyChallengeCategoryBreakdownResult,
  DailyChallengeHistoryItemView,
  DailyChallengeHistoryPage,
  DailyChallengeResult,
  DailyChallengeStreakFreezeView,
  DailyChallengeView,
  GetDailyChallengeHistoryParams,
  SubmitDailyChallengeAnswerParams,
} from "../types/dto";
