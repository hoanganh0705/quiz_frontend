import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import * as attemptsService from "@/features/attempts/services/attempts.service";
import * as instancesService from "@/features/instances/services";

import { useInstanceGameSocket } from "../hooks/useInstanceGameSocket";
import { useQuestionTimer } from "../hooks/useQuestionTimer";
import { useReconnectReconciliation } from "../hooks/useReconnectReconciliation";
import { useSubmitInstanceAnswer } from "../hooks/useSubmitInstanceAnswer";
import {
  selectAttemptId,
  selectGameplayBundle,
  selectGameplayClosure,
  selectGameplayFinalLeaderboard,
  selectGameplayIsReconciling,
  selectGameplayLastSequence,
  selectGameplayLeaderboard,
  selectGameplayProgress,
  selectGameplayResult,
  selectGameplaySubmission,
  useInstanceGameplayStore,
} from "../stores/instanceGameplay.store";

import type { QuizQuestionAuthorDto } from "@/lib/api/generated/schemas";
import type {
  AnswerResultDto,
  AnswerSubmissionAckDto,
  AnswerSubmissionDto,
  FinalLeaderboardDto,
  GameplayEventEnvelope,
  GameplaySocketConnectionState,
  InstanceClosedEventDto,
  LeaderboardUpdatedEventDto,
  PlayerProgressDto,
  PlayerQuestionBundleDto,
} from "../types/gameplay.types";

vi.mock("@/providers/QueryProvider", () => ({
  getQueryClient: vi.fn(),
}));

vi.mock("@/features/instances/services", () => ({
  getInstance: vi.fn(),
  getInstanceLeaderboard: vi.fn(),
}));

vi.mock("@/features/attempts/services/attempts.service", () => ({
  startAttempt: vi.fn(),
  submitAnswer: vi.fn(),
  withdrawAnswer: vi.fn(),
}));

vi.mock("../hooks/useInstanceGameSocket", () => ({
  useInstanceGameSocket: vi.fn(),
}));

vi.mock("../hooks/useQuestionTimer", () => ({
  useQuestionTimer: vi.fn(),
}));

const INSTANCE_ID = "inst-edge-001";
const OTHER_INSTANCE_ID = "inst-edge-002";

function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeQuestions(): QuizQuestionAuthorDto[] {
  return [
    {
      questionId: "q-1",
      quizVersionId: "qv-1",
      position: 1,
      questionText: "What is 2 + 2?",
      imageUrl: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      answerOptions: [
        {
          optionId: "opt-1",
          position: 1,
          value: "4",
          isCorrect: true,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
        {
          optionId: "opt-2",
          position: 2,
          value: "5",
          isCorrect: false,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    },
    {
      questionId: "q-2",
      quizVersionId: "qv-1",
      position: 2,
      questionText: "What is 3 + 3?",
      imageUrl: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      answerOptions: [
        {
          optionId: "opt-3",
          position: 1,
          value: "6",
          isCorrect: true,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
        {
          optionId: "opt-4",
          position: 2,
          value: "7",
          isCorrect: false,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    },
  ];
}

function makeQuestionBundle(
  questionId: string,
  instanceId = INSTANCE_ID,
): PlayerQuestionBundleDto {
  return {
    question: {
      id: questionId,
      instanceId,
      quizId: "quiz-1",
      quizTitle: "Realtime Quiz",
      index: 1,
      total: 2,
      text: `Question ${questionId}`,
      basePoints: 100,
      questionTiming: {
        startsAt: "2026-01-01T00:00:00.000Z",
        durationMs: 30_000,
        serverNow: "2026-01-01T00:00:01.000Z",
      },
    },
    options: [
      { id: "opt-1", index: 0, text: "Option A" },
      { id: "opt-2", index: 1, text: "Option B" },
    ],
  };
}

function makeEnvelope<T>(
  event: GameplayEventEnvelope<T>["event"],
  data: T,
  eventSequence: number,
  instanceId = INSTANCE_ID,
): GameplayEventEnvelope<T> {
  return {
    event,
    data,
    instanceId,
    eventSequence,
    emittedAt: "2026-01-01T00:00:05.000Z",
    payloadVersion: 1,
  };
}

function mockSocketHook(
  overrides: {
    connectionState?: GameplaySocketConnectionState;
    emitAnswer?: ReturnType<
      typeof vi.fn<
        (submission: AnswerSubmissionDto) => Promise<AnswerSubmissionAckDto>
      >
    >;
  } = {},
) {
  const emitAnswer =
    overrides.emitAnswer ??
    vi
      .fn<
        (submission: AnswerSubmissionDto) => Promise<AnswerSubmissionAckDto>
      >()
      .mockResolvedValue({
        questionId: "q-1",
        playerId: "player-1",
        submittedAt: "2026-01-01T00:00:05.000Z",
        accepted: true,
        submissionId: "sub-1",
      });

  vi.mocked(useInstanceGameSocket).mockReturnValue({
    connectionState: overrides.connectionState ?? "connected",
    lastError: null,
    subscribe: vi.fn().mockReturnValue(() => {}),
    emitAnswer,
    emitPlayerFinished: vi.fn().mockResolvedValue(undefined),
    emitEndGame: vi.fn().mockResolvedValue(undefined),
    payloadVersion: 1,
  });

  return { emitAnswer };
}

function mockTimerHook(isWindowOpen = true) {
  vi.mocked(useQuestionTimer).mockReturnValue({
    remainingMs: isWindowOpen ? 20_000 : 0,
    totalMs: 30_000,
    isWindowOpen,
    serverDriftMs: 0,
  });
}

describe("useReconnectReconciliation", () => {
  const invalidateQueries = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    useInstanceGameplayStore.getState().resetAll();
    vi.mocked(getQueryClient).mockReturnValue({
      invalidateQueries,
    } as unknown as ReturnType<typeof getQueryClient>);
  });

  afterEach(() => {
    useInstanceGameplayStore.getState().resetAll();
  });

  it("reconciles REST state and invalidates queries on mid-game disconnect -> reconnecting -> connected", async () => {
    useInstanceGameplayStore.getState().initializeQuestions(
      INSTANCE_ID,
      makeQuestions(),
      { quizTitle: "Live Battle", durationMs: 30_000, playerId: "player-1" },
    );

    const instanceDeferred = createDeferred<unknown>();
    const leaderboardDeferred = createDeferred<unknown>();
    vi.mocked(instancesService.getInstance).mockReturnValue(
      instanceDeferred.promise as ReturnType<
        typeof instancesService.getInstance
      >,
    );
    vi.mocked(instancesService.getInstanceLeaderboard).mockReturnValue(
      leaderboardDeferred.promise as ReturnType<
        typeof instancesService.getInstanceLeaderboard
      >,
    );

    let connectionState: GameplaySocketConnectionState = "connected";
    vi.mocked(useInstanceGameSocket).mockImplementation(() => ({
      connectionState,
      lastError: null,
      subscribe: vi.fn().mockReturnValue(() => {}),
      emitAnswer: vi.fn(),
      emitPlayerFinished: vi.fn(),
      emitEndGame: vi.fn(),
      payloadVersion: 1,
    }));

    const { result, rerender } = renderHook(() =>
      useReconnectReconciliation(INSTANCE_ID),
    );

    expect(result.current.isReconciling).toBe(false);
    expect(result.current.lastReconciledAt).toBeNull();
    expect(instancesService.getInstance).not.toHaveBeenCalled();

    // Mid-game disconnect then reconnecting should not trigger reconcile yet
    connectionState = "disconnected";
    rerender();
    connectionState = "reconnecting";
    rerender();
    expect(instancesService.getInstance).not.toHaveBeenCalled();

    // Reconnected -> triggers automatic REST reconciliation
    connectionState = "connected";
    rerender();

    await waitFor(() => {
      expect(result.current.isReconciling).toBe(true);
    });
    expect(
      selectGameplayIsReconciling(
        useInstanceGameplayStore.getState(),
        INSTANCE_ID,
      ),
    ).toBe(true);
    expect(instancesService.getInstance).toHaveBeenCalledWith(INSTANCE_ID);

    await act(async () => {
      instanceDeferred.resolve({ instanceId: INSTANCE_ID, status: "running" });
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(instancesService.getInstanceLeaderboard).toHaveBeenCalledWith(
        INSTANCE_ID,
      );
    });

    await act(async () => {
      leaderboardDeferred.resolve({ entries: [] });
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(result.current.isReconciling).toBe(false);
    });
    expect(
      selectGameplayIsReconciling(
        useInstanceGameplayStore.getState(),
        INSTANCE_ID,
      ),
    ).toBe(false);
    expect(result.current.lastReconciledAt).not.toBeNull();
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["instances", "leaderboard", INSTANCE_ID],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["instances", "detail", INSTANCE_ID],
    });
  });

  it("prevents overlapping reconciliation calls while already in-flight", async () => {
    mockSocketHook({ connectionState: "connected" });

    const instanceDeferred = createDeferred<unknown>();
    vi.mocked(instancesService.getInstance).mockReturnValue(
      instanceDeferred.promise as ReturnType<
        typeof instancesService.getInstance
      >,
    );
    vi.mocked(instancesService.getInstanceLeaderboard).mockResolvedValue(
      [] as unknown as Awaited<
        ReturnType<typeof instancesService.getInstanceLeaderboard>
      >,
    );

    const { result } = renderHook(() =>
      useReconnectReconciliation(INSTANCE_ID),
    );

    let firstPromise!: Promise<void>;
    let secondPromise!: Promise<void>;
    act(() => {
      firstPromise = result.current.reconcile();
      secondPromise = result.current.reconcile();
    });

    expect(instancesService.getInstance).toHaveBeenCalledTimes(1);

    await act(async () => {
      instanceDeferred.resolve({ instanceId: INSTANCE_ID });
      await Promise.all([firstPromise, secondPromise]);
    });

    expect(result.current.isReconciling).toBe(false);
    expect(result.current.lastReconciledAt).not.toBeNull();
  });

  it("resets reconciling state on terminal REST failure and allows a later retry", async () => {
    useInstanceGameplayStore.getState().initializeQuestions(
      INSTANCE_ID,
      makeQuestions(),
      { quizTitle: "Terminal Room", durationMs: 30_000, playerId: "player-1" },
    );
    mockSocketHook({ connectionState: "connected" });

    vi.mocked(instancesService.getInstance).mockRejectedValueOnce(
      new ApiError({
        status: 410,
        code: "INSTANCE_CLOSED",
        message: "Instance has closed",
      }),
    );

    const { result } = renderHook(() =>
      useReconnectReconciliation(INSTANCE_ID),
    );

    await act(async () => {
      await expect(result.current.reconcile()).rejects.toThrow(
        "Instance has closed",
      );
    });

    expect(result.current.isReconciling).toBe(false);
    expect(
      selectGameplayIsReconciling(
        useInstanceGameplayStore.getState(),
        INSTANCE_ID,
      ),
    ).toBe(false);
    expect(result.current.lastReconciledAt).toBeNull();
    expect(instancesService.getInstanceLeaderboard).not.toHaveBeenCalled();

    // Retry succeeds after recovery
    vi.mocked(instancesService.getInstance).mockResolvedValueOnce(
      {} as Awaited<ReturnType<typeof instancesService.getInstance>>,
    );
    vi.mocked(instancesService.getInstanceLeaderboard).mockResolvedValueOnce(
      [] as unknown as Awaited<
        ReturnType<typeof instancesService.getInstanceLeaderboard>
      >,
    );

    await act(async () => {
      await result.current.reconcile();
    });

    expect(result.current.isReconciling).toBe(false);
    expect(result.current.lastReconciledAt).not.toBeNull();
  });

  it("completes reconciliation gracefully when QueryClient throws", async () => {
    mockSocketHook({ connectionState: "connected" });
    vi.mocked(instancesService.getInstance).mockResolvedValue(
      {} as Awaited<ReturnType<typeof instancesService.getInstance>>,
    );
    vi.mocked(instancesService.getInstanceLeaderboard).mockResolvedValue(
      [] as unknown as Awaited<
        ReturnType<typeof instancesService.getInstanceLeaderboard>
      >,
    );
    vi.mocked(getQueryClient).mockImplementation(() => {
      throw new Error("QueryClient not initialized");
    });

    const { result } = renderHook(() =>
      useReconnectReconciliation(INSTANCE_ID),
    );

    await act(async () => {
      await result.current.reconcile();
    });

    expect(result.current.isReconciling).toBe(false);
    expect(result.current.lastReconciledAt).not.toBeNull();
  });

  it("no-ops when instanceId is null, ignores direct disconnected -> connected, and unmounts cleanly", async () => {
    let connectionState: GameplaySocketConnectionState = "disconnected";
    vi.mocked(useInstanceGameSocket).mockImplementation(() => ({
      connectionState,
      lastError: null,
      subscribe: vi.fn().mockReturnValue(() => {}),
      emitAnswer: vi.fn(),
      emitPlayerFinished: vi.fn(),
      emitEndGame: vi.fn(),
      payloadVersion: 1,
    }));

    const { result: nullResult } = renderHook(() =>
      useReconnectReconciliation(null),
    );
    await act(async () => {
      await nullResult.current.reconcile();
    });
    expect(instancesService.getInstance).not.toHaveBeenCalled();

    // Direct disconnected -> connected without passing through reconnecting
    const { rerender, unmount } = renderHook(() =>
      useReconnectReconciliation(INSTANCE_ID),
    );
    connectionState = "connected";
    rerender();
    expect(instancesService.getInstance).not.toHaveBeenCalled();

    // Unmount while a manual reconcile is still pending
    const pendingInstance = createDeferred<unknown>();
    vi.mocked(instancesService.getInstance).mockReturnValue(
      pendingInstance.promise as ReturnType<
        typeof instancesService.getInstance
      >,
    );
    vi.mocked(instancesService.getInstanceLeaderboard).mockResolvedValue(
      [] as unknown as Awaited<
        ReturnType<typeof instancesService.getInstanceLeaderboard>
      >,
    );

    const { result: unmountResult, unmount: unmountPending } = renderHook(() =>
      useReconnectReconciliation(INSTANCE_ID),
    );
    let inFlight!: Promise<void>;
    act(() => {
      inFlight = unmountResult.current.reconcile();
    });

    unmount();
    unmountPending();

    await act(async () => {
      pendingInstance.resolve({ instanceId: INSTANCE_ID });
      await inFlight;
    });

    expect(instancesService.getInstanceLeaderboard).toHaveBeenCalledWith(
      INSTANCE_ID,
    );
  });
});

describe("useSubmitInstanceAnswer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useInstanceGameplayStore.getState().resetAll();
    mockTimerHook(true);
  });

  afterEach(() => {
    useInstanceGameplayStore.getState().resetAll();
  });

  it("emits answer submission payload, updates store optimistically, and persists via REST", async () => {
    const store = useInstanceGameplayStore.getState();
    store.initializeQuestions(INSTANCE_ID, makeQuestions(), {
      quizTitle: "Realtime Battle",
      durationMs: 30_000,
      playerId: "player-1",
    });
    store.setAttemptId(INSTANCE_ID, "attempt-1");

    const { emitAnswer } = mockSocketHook();
    vi.mocked(attemptsService.submitAnswer).mockResolvedValue(
      {} as Awaited<ReturnType<typeof attemptsService.submitAnswer>>,
    );

    const { result } = renderHook(() =>
      useSubmitInstanceAnswer(INSTANCE_ID, "q-1"),
    );

    expect(result.current.state).toBe("idle");
    expect(result.current.canSubmit).toBe(true);
    expect(result.current.selectedOptionId).toBeNull();

    await act(async () => {
      await result.current.submit("opt-1");
    });

    expect(emitAnswer).toHaveBeenCalledTimes(1);
    const emittedPayload = emitAnswer.mock.calls[0]?.[0];
    expect(emittedPayload).toMatchObject({
      questionId: "q-1",
      optionId: "opt-1",
      submittedAt: expect.any(String),
      clientToken: expect.any(String),
    });
    expect(emittedPayload.timeTakenMs).toBeGreaterThanOrEqual(100);
    expect(emittedPayload.timeTakenMs).toBeLessThanOrEqual(600_000);

    expect(result.current.state).toBe("accepted");
    expect(result.current.selectedOptionId).toBe("opt-1");
    expect(result.current.submission).toMatchObject({
      questionId: "q-1",
      accepted: true,
    });

    await waitFor(() => {
      expect(attemptsService.submitAnswer).toHaveBeenCalledWith("attempt-1", {
        questionId: "q-1",
        selectedOptionId: "opt-1",
        timeTakenMs: emittedPayload.timeTakenMs,
      });
    });
  });

  it("lazily starts an attempt when attemptId is missing and quizId is configured", async () => {
    const store = useInstanceGameplayStore.getState();
    store.initializeQuestions(INSTANCE_ID, makeQuestions(), {
      quizTitle: "Lazy Attempt Quiz",
      durationMs: 30_000,
      playerId: "player-1",
    });
    store.setQuizId(INSTANCE_ID, "quiz-99");

    mockSocketHook();
    vi.mocked(attemptsService.startAttempt).mockResolvedValue({
      attemptId: "attempt-created",
    } as unknown as Awaited<ReturnType<typeof attemptsService.startAttempt>>);
    vi.mocked(attemptsService.submitAnswer).mockResolvedValue(
      {} as Awaited<ReturnType<typeof attemptsService.submitAnswer>>,
    );

    const { result } = renderHook(() =>
      useSubmitInstanceAnswer(INSTANCE_ID, "q-1"),
    );

    await act(async () => {
      await result.current.submit("opt-1");
    });

    await waitFor(() => {
      expect(attemptsService.startAttempt).toHaveBeenCalledWith("quiz-99", {
        contextType: "solo",
        contextRefId: INSTANCE_ID,
      });
      expect(
        selectAttemptId(useInstanceGameplayStore.getState(), INSTANCE_ID),
      ).toBe("attempt-created");
      expect(attemptsService.submitAnswer).toHaveBeenCalledWith(
        "attempt-created",
        expect.objectContaining({
          questionId: "q-1",
          selectedOptionId: "opt-1",
        }),
      );
    });
  });

  it("blocks submission when the question window is closed/expired or IDs are null", async () => {
    useInstanceGameplayStore.getState().initializeQuestions(
      INSTANCE_ID,
      makeQuestions(),
      { quizTitle: "Expired Window", durationMs: 30_000, playerId: "player-1" },
    );

    const { emitAnswer } = mockSocketHook();
    mockTimerHook(false);

    const { result } = renderHook(() =>
      useSubmitInstanceAnswer(INSTANCE_ID, "q-1"),
    );

    expect(result.current.canSubmit).toBe(false);

    await act(async () => {
      await result.current.submit("opt-1");
    });

    expect(emitAnswer).not.toHaveBeenCalled();
    expect(attemptsService.submitAnswer).not.toHaveBeenCalled();
    expect(result.current.selectedOptionId).toBeNull();
    expect(result.current.state).toBe("idle");

    // Also blocks when currentQuestionId is null
    mockTimerHook(true);
    const { result: nullQuestionResult } = renderHook(() =>
      useSubmitInstanceAnswer(INSTANCE_ID, null),
    );
    expect(nullQuestionResult.current.canSubmit).toBe(false);
    await act(async () => {
      await nullQuestionResult.current.submit("opt-1");
    });
    expect(emitAnswer).not.toHaveBeenCalled();
  });

  it("withdraws and resubmits when REST returns 409 ATTEMPT_QUESTION_ALREADY_ANSWERED", async () => {
    const store = useInstanceGameplayStore.getState();
    store.initializeQuestions(INSTANCE_ID, makeQuestions(), {
      quizTitle: "Answer Change Quiz",
      durationMs: 30_000,
      playerId: "player-1",
    });
    store.setAttemptId(INSTANCE_ID, "attempt-1");

    mockSocketHook();
    vi.mocked(attemptsService.submitAnswer)
      .mockRejectedValueOnce(
        new ApiError({
          status: 409,
          code: "ATTEMPT_QUESTION_ALREADY_ANSWERED",
          message: "Question already answered",
        }),
      )
      .mockResolvedValueOnce(
        {} as Awaited<ReturnType<typeof attemptsService.submitAnswer>>,
      );
    vi.mocked(attemptsService.withdrawAnswer).mockResolvedValue(
      {} as Awaited<ReturnType<typeof attemptsService.withdrawAnswer>>,
    );

    const { result } = renderHook(() =>
      useSubmitInstanceAnswer(INSTANCE_ID, "q-1"),
    );

    await act(async () => {
      await result.current.submit("opt-2");
    });

    await waitFor(() => {
      expect(attemptsService.withdrawAnswer).toHaveBeenCalledWith(
        "attempt-1",
        "q-1",
      );
      expect(attemptsService.submitAnswer).toHaveBeenCalledTimes(2);
    });
    expect(attemptsService.submitAnswer).toHaveBeenLastCalledWith(
      "attempt-1",
      expect.objectContaining({
        questionId: "q-1",
        selectedOptionId: "opt-2",
      }),
    );
  });

  it("surfaces non-transient WS ApiError as rejected state and clears via reset or question change", async () => {
    useInstanceGameplayStore.getState().initializeQuestions(
      INSTANCE_ID,
      makeQuestions(),
      { quizTitle: "Error Handling", durationMs: 30_000, playerId: "player-1" },
    );

    const emitAnswer = vi
      .fn<
        (submission: AnswerSubmissionDto) => Promise<AnswerSubmissionAckDto>
      >()
      .mockRejectedValueOnce(
        new ApiError({
          status: 409,
          code: "DUPLICATE_ANSWER",
          message: "Duplicate answer rejected",
        }),
      )
      .mockRejectedValueOnce(
        new ApiError({
          status: 400,
          code: "ANSWER_WINDOW_CLOSED",
          message: "Window already closed",
        }),
      );
    mockSocketHook({ emitAnswer });

    const { result, rerender } = renderHook(
      ({ questionId }: { questionId: string | null }) =>
        useSubmitInstanceAnswer(INSTANCE_ID, questionId),
      { initialProps: { questionId: "q-1" as string | null } },
    );

    await act(async () => {
      await result.current.submit("opt-1");
    });

    expect(result.current.state).toBe("rejected");
    expect(result.current.lastError?.code).toBe("DUPLICATE_ANSWER");

    act(() => {
      result.current.reset();
    });
    expect(result.current.lastError).toBeNull();
    expect(result.current.state).toBe("accepted");

    await act(async () => {
      await result.current.submit("opt-2");
    });
    expect(result.current.state).toBe("rejected");
    expect(result.current.lastError?.code).toBe("ANSWER_WINDOW_CLOSED");

    // Moving to q-2 scopes out q-1's error
    rerender({ questionId: "q-2" });
    expect(result.current.lastError).toBeNull();
    expect(result.current.state).toBe("idle");
  });

  it.each(["DISCONNECT", "TIMEOUT", "AUTH_REQUIRED", "ATTEMPT_NOT_READY"])(
    "suppresses transient WS error code %s without rejecting optimistic selection",
    async (transientCode) => {
      useInstanceGameplayStore.getState().initializeQuestions(
        INSTANCE_ID,
        makeQuestions(),
        { quizTitle: "Transient WS", durationMs: 30_000, playerId: "player-1" },
      );

      const emitAnswer = vi
        .fn<
          (submission: AnswerSubmissionDto) => Promise<AnswerSubmissionAckDto>
        >()
        .mockRejectedValue(
        new ApiError({
          status: 503,
          code: transientCode,
          message: `Transient ${transientCode}`,
        }),
      );
      mockSocketHook({ emitAnswer });

      const { result } = renderHook(() =>
        useSubmitInstanceAnswer(INSTANCE_ID, "q-1"),
      );

      await act(async () => {
        await result.current.submit("opt-1");
      });

      expect(result.current.lastError).toBeNull();
      expect(result.current.state).toBe("accepted");
      expect(result.current.selectedOptionId).toBe("opt-1");
    },
  );
});

describe("instanceGameplay.store socket event reducers & sequence guards", () => {
  beforeEach(() => {
    useInstanceGameplayStore.getState().resetAll();
  });

  afterEach(() => {
    useInstanceGameplayStore.getState().resetAll();
  });

  it("applyQuestionRevealed updates bundle, clears prior result, restores existing selection, and drops stale/duplicate sequences", () => {
    const store = useInstanceGameplayStore.getState();

    store.applyQuestionRevealed(
      makeEnvelope("question_revealed", makeQuestionBundle("q-1"), 5),
    );
    expect(
      selectGameplayBundle(useInstanceGameplayStore.getState(), INSTANCE_ID)
        ?.question.id,
    ).toBe("q-1");
    expect(
      selectGameplayLastSequence(
        useInstanceGameplayStore.getState(),
        INSTANCE_ID,
        "question_revealed",
      ),
    ).toBe(5);

    // Duplicate (seq 5) and out-of-order (seq 3) are ignored
    store.applyQuestionRevealed(
      makeEnvelope("question_revealed", makeQuestionBundle("q-dup"), 5),
    );
    store.applyQuestionRevealed(
      makeEnvelope("question_revealed", makeQuestionBundle("q-old"), 3),
    );
    expect(
      selectGameplayBundle(useInstanceGameplayStore.getState(), INSTANCE_ID)
        ?.question.id,
    ).toBe("q-1");

    // Pre-populate selection for q-2 and a prior result for q-1
    store.hydrateSelectedAnswers(INSTANCE_ID, { "q-2": "opt-3" });
    store.applyAnswerResult(
      makeEnvelope<AnswerResultDto>(
        "answer_result",
        {
          questionId: "q-1",
          playerId: "player-1",
          submittedOptionId: "opt-1",
          accepted: true,
          awardedPoints: 100,
          revealed: true,
          isCorrect: true,
          serverNow: "2026-01-01T00:00:06.000Z",
          eventSequence: 1,
        },
        1,
      ),
    );
    expect(
      selectGameplayResult(useInstanceGameplayStore.getState(), INSTANCE_ID),
    ).not.toBeNull();

    // Newer sequence (seq 6) reveals q-2, clears prior result, restores submission
    store.applyQuestionRevealed(
      makeEnvelope("question_revealed", makeQuestionBundle("q-2"), 6),
    );
    const nextState = useInstanceGameplayStore.getState();
    expect(selectGameplayBundle(nextState, INSTANCE_ID)?.question.id).toBe(
      "q-2",
    );
    expect(selectGameplayResult(nextState, INSTANCE_ID)).toBeNull();
    expect(selectGameplaySubmission(nextState, INSTANCE_ID)).toMatchObject({
      questionId: "q-2",
      accepted: true,
      selectedOptionId: "opt-3",
    });
    expect(
      selectGameplayLastSequence(nextState, INSTANCE_ID, "question_revealed"),
    ).toBe(6);
  });

  it("applyAnswerResult accumulates progress score and drops duplicate/stale sequences", () => {
    const store = useInstanceGameplayStore.getState();
    const initialProgress: PlayerProgressDto = {
      instanceId: INSTANCE_ID,
      playerId: "player-1",
      answeredCount: 1,
      totalQuestions: 2,
      currentScore: 100,
      rank: 1,
      isConnected: true,
      eventSequence: 1,
    };
    store.applyPlayerProgress(initialProgress);

    store.applyAnswerResult(
      makeEnvelope<AnswerResultDto>(
        "answer_result",
        {
          questionId: "q-1",
          playerId: "player-1",
          submittedOptionId: "opt-1",
          accepted: true,
          awardedPoints: 150,
          revealed: true,
          isCorrect: true,
          serverNow: "2026-01-01T00:00:06.000Z",
          eventSequence: 2,
        },
        2,
      ),
    );
    expect(
      selectGameplayProgress(useInstanceGameplayStore.getState(), INSTANCE_ID)
        ?.currentScore,
    ).toBe(250);

    // Duplicate seq 2 and stale seq 1 must be ignored
    store.applyAnswerResult(
      makeEnvelope<AnswerResultDto>(
        "answer_result",
        {
          questionId: "q-1",
          playerId: "player-1",
          submittedOptionId: "opt-1",
          accepted: true,
          awardedPoints: 500,
          revealed: true,
          isCorrect: true,
          serverNow: "2026-01-01T00:00:07.000Z",
          eventSequence: 2,
        },
        2,
      ),
    );
    store.applyAnswerResult(
      makeEnvelope<AnswerResultDto>(
        "answer_result",
        {
          questionId: "q-0",
          playerId: "player-1",
          submittedOptionId: "opt-1",
          accepted: true,
          awardedPoints: 999,
          revealed: true,
          isCorrect: true,
          serverNow: "2026-01-01T00:00:04.000Z",
          eventSequence: 1,
        },
        1,
      ),
    );

    const state = useInstanceGameplayStore.getState();
    expect(selectGameplayProgress(state, INSTANCE_ID)?.currentScore).toBe(250);
    expect(selectGameplayResult(state, INSTANCE_ID)?.awardedPoints).toBe(150);
  });

  it("applyLeaderboardUpdated rounds fractional scores and guards against stale/duplicate sequences", () => {
    const store = useInstanceGameplayStore.getState();
    const payloadV4: LeaderboardUpdatedEventDto = {
      instanceId: INSTANCE_ID,
      updatedAt: "2026-01-01T00:00:10.000Z",
      eventSequence: 4,
      entries: [
        {
          playerId: "p-1",
          displayName: "Alice",
          score: 149.6,
          rank: 1,
          answeredCount: 2,
          lastAwardedAt: "2026-01-01T00:00:10.000Z",
          eventSequence: 4,
        },
        {
          playerId: "p-2",
          displayName: "Bob",
          score: 80.2,
          rank: 2,
          answeredCount: 1,
          lastAwardedAt: "2026-01-01T00:00:09.000Z",
          eventSequence: 4,
        },
      ],
    };

    store.applyLeaderboardUpdated(
      makeEnvelope("leaderboard_updated", payloadV4, 4),
    );

    let leaderboard = selectGameplayLeaderboard(
      useInstanceGameplayStore.getState(),
      INSTANCE_ID,
    );
    expect(leaderboard.map((e) => e.score)).toEqual([150, 80]);

    // Duplicate (seq 4) and stale (seq 2) are ignored
    store.applyLeaderboardUpdated(
      makeEnvelope(
        "leaderboard_updated",
        { ...payloadV4, entries: [] },
        4,
      ),
    );
    store.applyLeaderboardUpdated(
      makeEnvelope(
        "leaderboard_updated",
        { ...payloadV4, eventSequence: 2, entries: [] },
        2,
      ),
    );
    leaderboard = selectGameplayLeaderboard(
      useInstanceGameplayStore.getState(),
      INSTANCE_ID,
    );
    expect(leaderboard).toHaveLength(2);

    // Newer sequence (seq 5) applies
    store.applyLeaderboardUpdated(
      makeEnvelope(
        "leaderboard_updated",
        {
          ...payloadV4,
          eventSequence: 5,
          entries: [{ ...payloadV4.entries[0]!, score: 300.4 }],
        },
        5,
      ),
    );
    leaderboard = selectGameplayLeaderboard(
      useInstanceGameplayStore.getState(),
      INSTANCE_ID,
    );
    expect(leaderboard).toHaveLength(1);
    expect(leaderboard[0]?.score).toBe(300);
  });

  it("applyPlayerProgress enforces monotonic eventSequence", () => {
    const store = useInstanceGameplayStore.getState();

    store.applyPlayerProgress({
      instanceId: INSTANCE_ID,
      playerId: "player-1",
      answeredCount: 2,
      totalQuestions: 5,
      currentScore: 200,
      rank: 2,
      isConnected: true,
      eventSequence: 3,
    });

    // Duplicate and stale sequences are dropped
    store.applyPlayerProgress({
      instanceId: INSTANCE_ID,
      playerId: "player-1",
      answeredCount: 0,
      totalQuestions: 5,
      currentScore: 0,
      rank: 5,
      isConnected: false,
      eventSequence: 3,
    });
    store.applyPlayerProgress({
      instanceId: INSTANCE_ID,
      playerId: "player-1",
      answeredCount: 1,
      totalQuestions: 5,
      currentScore: 100,
      rank: 4,
      isConnected: true,
      eventSequence: 1,
    });
    expect(
      selectGameplayProgress(useInstanceGameplayStore.getState(), INSTANCE_ID),
    ).toMatchObject({ answeredCount: 2, currentScore: 200, eventSequence: 3 });

    // Newer sequence applies
    store.applyPlayerProgress({
      instanceId: INSTANCE_ID,
      playerId: "player-1",
      answeredCount: 3,
      totalQuestions: 5,
      currentScore: 300,
      rank: 1,
      isConnected: true,
      eventSequence: 4,
    });
    expect(
      selectGameplayProgress(useInstanceGameplayStore.getState(), INSTANCE_ID),
    ).toMatchObject({ answeredCount: 3, currentScore: 300, eventSequence: 4 });
  });

  it("applyInstanceClosed and applyFinalLeaderboard normalize scores, backfill closure leaderboard, and guard stale sequences", () => {
    const store = useInstanceGameplayStore.getState();
    store.initializeQuestions(INSTANCE_ID, makeQuestions(), {
      quizTitle: "Closing Battle",
      durationMs: 30_000,
      playerId: "player-1",
    });

    const closedEvent: InstanceClosedEventDto = {
      instanceId: INSTANCE_ID,
      status: "closed",
      closedAt: "2026-01-01T00:01:00.000Z",
      reason: "normal",
      finalLeaderboard: null,
      eventSequence: 10,
    };

    store.applyInstanceClosed(
      makeEnvelope("instance_closed", closedEvent, 10),
    );
    expect(
      selectGameplayClosure(useInstanceGameplayStore.getState(), INSTANCE_ID)
        ?.status,
    ).toBe("closed");
    expect(
      selectGameplayFinalLeaderboard(
        useInstanceGameplayStore.getState(),
        INSTANCE_ID,
      ),
    ).toBeNull();

    // Duplicate/stale instance_closed events are ignored
    store.applyInstanceClosed(
      makeEnvelope(
        "instance_closed",
        { ...closedEvent, status: "cancelled", reason: "host_cancelled" },
        10,
      ),
    );
    store.applyInstanceClosed(
      makeEnvelope(
        "instance_closed",
        { ...closedEvent, status: "cancelled", reason: "stale" },
        9,
      ),
    );
    expect(
      selectGameplayClosure(useInstanceGameplayStore.getState(), INSTANCE_ID)
        ?.reason,
    ).toBe("normal");

    // Final leaderboard arrives after closure: rounds score, falls back totalQuestions to allQuestions.length (2), and backfills closure
    const finalLeaderboard: FinalLeaderboardDto = {
      instanceId: INSTANCE_ID,
      closedAt: "2026-01-01T00:01:01.000Z",
      winnerPlayerId: "player-1",
      totalQuestions: 0,
      entries: [
        {
          playerId: "player-1",
          displayName: "Alice",
          score: 199.7,
          rank: 1,
          answeredCount: 2,
          lastAwardedAt: "2026-01-01T00:01:00.000Z",
          eventSequence: 11,
        },
      ],
    };

    store.applyFinalLeaderboard(
      makeEnvelope("instance_final_leaderboard", finalLeaderboard, 11),
    );

    const afterFinal = useInstanceGameplayStore.getState();
    const resolvedFinal = selectGameplayFinalLeaderboard(
      afterFinal,
      INSTANCE_ID,
    );
    expect(resolvedFinal?.totalQuestions).toBe(2);
    expect(resolvedFinal?.entries[0]?.score).toBe(200);
    expect(
      selectGameplayClosure(afterFinal, INSTANCE_ID)?.finalLeaderboard,
    ).toEqual(resolvedFinal);

    // Duplicate/stale final leaderboard is ignored
    store.applyFinalLeaderboard(
      makeEnvelope(
        "instance_final_leaderboard",
        { ...finalLeaderboard, winnerPlayerId: "stale-winner" },
        11,
      ),
    );
    store.applyFinalLeaderboard(
      makeEnvelope(
        "instance_final_leaderboard",
        { ...finalLeaderboard, winnerPlayerId: "older-winner" },
        8,
      ),
    );
    expect(
      selectGameplayFinalLeaderboard(
        useInstanceGameplayStore.getState(),
        INSTANCE_ID,
      )?.winnerPlayerId,
    ).toBe("player-1");
  });

  it("tracks sequences independently per event type and per instanceId, and resets cleanly", () => {
    const store = useInstanceGameplayStore.getState();

    // High leaderboard sequence does not block a lower question_revealed sequence
    store.applyLeaderboardUpdated(
      makeEnvelope<LeaderboardUpdatedEventDto>(
        "leaderboard_updated",
        {
          instanceId: INSTANCE_ID,
          updatedAt: "2026-01-01T00:00:10.000Z",
          eventSequence: 100,
          entries: [],
        },
        100,
      ),
    );
    store.applyQuestionRevealed(
      makeEnvelope("question_revealed", makeQuestionBundle("q-1"), 1),
    );

    // Separate instance maintains independent state
    store.applyQuestionRevealed(
      makeEnvelope(
        "question_revealed",
        makeQuestionBundle("q-other", OTHER_INSTANCE_ID),
        1,
        OTHER_INSTANCE_ID,
      ),
    );

    expect(
      selectGameplayBundle(useInstanceGameplayStore.getState(), INSTANCE_ID)
        ?.question.id,
    ).toBe("q-1");
    expect(
      selectGameplayBundle(
        useInstanceGameplayStore.getState(),
        OTHER_INSTANCE_ID,
      )?.question.id,
    ).toBe("q-other");

    // reset(instanceId) clears only the targeted instance
    store.reset(INSTANCE_ID);
    expect(
      selectGameplayBundle(useInstanceGameplayStore.getState(), INSTANCE_ID),
    ).toBeNull();
    expect(
      selectGameplayBundle(
        useInstanceGameplayStore.getState(),
        OTHER_INSTANCE_ID,
      )?.question.id,
    ).toBe("q-other");

    // resetAll() clears every remaining entry
    store.resetAll();
    expect(useInstanceGameplayStore.getState().entries).toEqual({});
  });
});
