"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { ApiError, isApiError, useOptimisticMutation } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { getQueryClient } from "@/providers/QueryProvider";
import { useToast } from "@/providers/ToastProvider";

import { DAILY_CHALLENGE_KEYS } from "@/features/daily-challenge/query-keys";
import { LEADERBOARD_KEYS } from "@/features/leaderboard/query-keys";
import { submitDailyChallengeAnswer } from "@/features/daily-challenge/services/daily-challenge.service";
import { useQuizByIdOrSlug } from "@/features/quizzes/hooks/useQuizByIdOrSlug";
import { useUserStore } from "@/features/users/store/user-store";

import type {
  OptimisticMutationCall,
  OptimisticMutationResult,
} from "@/lib/api";
import type { DailyChallengeAnswerResponseView } from "@/features/daily-challenge/services/daily-challenge.service";
import type { PlayerQuestion } from "@/features/quizzes/lib/quiz-player-view";

export type DailyChallengePlayStatus =
  "idle" | "submitting" | "reveal" | "completed" | "error";

export interface UseDailyChallengePlayParams {
  quizId: string | null;

  onTodayRefresh?: () => Promise<void> | void;
}

export interface DailyChallengeRevealFeedback {
  explanation: string | null;
  selectedOptionExplanation: string | null;
  correctOptionExplanation: string | null;
}

export interface UseDailyChallengePlayResult {
  questions: readonly PlayerQuestion[];
  currentIndex: number;
  totalQuestions: number;
  status: DailyChallengePlayStatus;
  lastRevealCorrect: boolean | null;
  lastRevealFeedback: DailyChallengeRevealFeedback | null;
  finalScore: number | null;
  earnedFreezeMilestone: 3 | 7 | 14 | null;
  lastError: ApiError | null;
  isQuizLoading: boolean;
  submitAnswer: (selectedOptionId: string | null) => Promise<void>;
  advance: () => void;
  reset: () => void;
}

export function useDailyChallengePlay(
  params: UseDailyChallengePlayParams,
): UseDailyChallengePlayResult {
  const { quizId, onTodayRefresh } = params;
  const toast = useToast();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [status, setStatus] = useState<DailyChallengePlayStatus>("idle");
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [earnedFreezeMilestone, setEarnedFreezeMilestone] = useState<
    3 | 7 | 14 | null
  >(null);
  const [lastError, setLastError] = useState<ApiError | null>(null);
  const [lastRevealCorrect, setLastRevealCorrect] = useState<boolean | null>(
    null,
  );
  const [lastRevealFeedback, setLastRevealFeedback] =
    useState<DailyChallengeRevealFeedback | null>(null);

  const nextIndexRef = useRef<number | null>(null);

  // `useQuizByIdOrSlug` is called with `quizId` so the question list is
  // fetched eagerly. This is intentional: the play surface renders the
  // first question immediately on mount. A future optimization is to have
  // the daily-challenge today endpoint include the day's question list
  // (the backend already knows which questions belong to the day), so the
  // quiz endpoint fetch is dropped entirely.
  const { quiz, isLoading: isQuizLoading } = useQuizByIdOrSlug(quizId);

  const questions: PlayerQuestion[] = useMemo(() => {
    return quiz?.publishedVersion?.questions ?? [];
  }, [quiz]);

  const totalQuestions = questions.length;

  const mutation = useOptimisticMutation();

  const submitAnswer = useCallback(
    async (selectedOptionId: string | null): Promise<void> => {
      if (!quizId) return;
      if (status === "submitting" || status === "completed") return;

      setStatus("submitting");
      setLastError(null);

      const optimisticKey = DAILY_CHALLENGE_KEYS.play(quizId, currentIndex);
      const payload: Parameters<typeof submitDailyChallengeAnswer>[0] = {
        questionIndex: currentIndex,
        selectedOptionId,
      };

      const call: OptimisticMutationCall<
        DailyChallengeAnswerResponseView,
        DailyChallengeAnswerResponseView
      > = {
        key: optimisticKey,
        optimisticData: (current) => current,
        run: async () => {
          const result = await submitDailyChallengeAnswer(payload);
          if (result.kind === "ok") {
            return result.data;
          }
          if (result.kind === "missing-endpoint") {
            throw ApiError.fromInput({
              status: 501,
              code: "DAILY_CHALLENGE_NOT_IMPLEMENTED",
              message: "Daily challenge answer endpoint unavailable",
            });
          }
          throw result.error;
        },
        onSuccess: (data) => {
          nextIndexRef.current = data.nextQuestionIndex;
          setLastRevealCorrect(data.correct);
          const hasFeedback =
            Boolean(data.explanation?.trim()) ||
            Boolean(data.selectedOptionExplanation?.trim()) ||
            Boolean(data.correctOptionExplanation?.trim());
          setLastRevealFeedback(
            hasFeedback
              ? {
                  explanation: data.explanation ?? null,
                  selectedOptionExplanation:
                    data.selectedOptionExplanation ?? null,
                  correctOptionExplanation:
                    data.correctOptionExplanation ?? null,
                }
              : null,
          );
          if (data.completed) {
            const score = data.scorePercent ?? 0;
            const milestone = data.streakFreeze?.justEarnedMilestone ?? null;
            setFinalScore(score);
            setEarnedFreezeMilestone(milestone);
            setStatus("completed");
            if (milestone !== null) {
              toast.success(
                "Streak Freeze earned!",
                `You reached a ${milestone}-day streak and earned +1 Streak Freeze.`,
              );
            } else {
              toast.success(
                "Daily Challenge complete!",
                `You finished with a score of ${score}%.`,
              );
            }
            try {
              const qc = getQueryClient();
              void qc.invalidateQueries({ queryKey: DAILY_CHALLENGE_KEYS.all });
              void qc.invalidateQueries({ queryKey: LEADERBOARD_KEYS.all });
            } catch {
              // Fail-open when QueryClient is unavailable
            }
            void useUserStore.getState().fetchCurrentUser();
            void onTodayRefresh?.();
          } else {
            setStatus("reveal");
          }
        },
        onError: (apiError) => {
          const typed = isApiError(apiError) ? apiError : null;
          setLastError(typed);
          setStatus("error");
          pushErrorToast(toast, apiError, "Couldn't submit answer");
          if (typed?.status === 409 && onTodayRefresh) {
            void onTodayRefresh();
          }
        },
      };

      const result: OptimisticMutationResult<DailyChallengeAnswerResponseView> =
        await mutation.mutate(call);

      if (result.status === "cooldown" || result.status === "cancelled") {
        setStatus("idle");
      }
    },
    [quizId, currentIndex, status, mutation, onTodayRefresh, toast],
  );

  const advance = useCallback((): void => {
    const next = nextIndexRef.current;
    if (next === null) return;
    setCurrentIndex(next);
    setLastRevealCorrect(null);
    setLastRevealFeedback(null);
    setStatus("idle");
    nextIndexRef.current = null;
  }, []);

  const reset = useCallback((): void => {
    setCurrentIndex(0);
    setStatus("idle");
    setFinalScore(null);
    setEarnedFreezeMilestone(null);
    setLastError(null);
    setLastRevealCorrect(null);
    setLastRevealFeedback(null);
    nextIndexRef.current = null;
  }, []);

  return {
    questions,
    currentIndex,
    totalQuestions,
    status,
    lastRevealCorrect,
    lastRevealFeedback,
    finalScore,
    earnedFreezeMilestone,
    lastError,
    isQuizLoading,
    submitAnswer,
    advance,
    reset,
  };
}

export type { DailyChallengeAnswerResponseView };
