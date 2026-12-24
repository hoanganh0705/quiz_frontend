"use client";

import { useCallback, useEffect, useRef } from "react";

import { ApiError, isApiError } from "@/lib/api";
import { decodeWsError, useRealtimeEvent } from "@/lib/realtime";
import { getQueryClient } from "@/providers/QueryProvider";

import {
  INSTANCE_JOIN_EVENT,
  normalizeSocketError,
  useInstanceNamespaceSocket,
} from "@/features/instances/hooks/useInstanceNamespaceSocket";

import { useInstanceGameplayStore } from "../stores/instanceGameplay.store";

import type {
  AnswerResultDto,
  AnswerSubmissionAckDto,
  AnswerSubmissionDto,
  FinalLeaderboardDto,
  GameplayEventEnvelope,
  GameplaySocketConnectionState,
  GameplayWsErrorCode,
  InstanceClosedEventDto,
  LeaderboardEntryDto,
  PlayerQuestionBundleDto,
} from "../types/gameplay.types";

export const GAMEPLAY_PAYLOAD_VERSION = 1 as const;

const EMIT_ANSWER_EVENT = "answer_submitted" as const;
const EMIT_PLAYER_FINISHED_EVENT = "player_finished" as const;
const EMIT_END_GAME_EVENT = "end_game" as const;

const QUESTION_REVEALED_EVENT = "question_revealed" as const;
const ANSWER_RESULT_EVENT = "answer_result" as const;
const LEADERBOARD_UPDATED_EVENT = "leaderboard_updated" as const;
const INSTANCE_CLOSED_EVENT = "instance_closed" as const;
const INSTANCE_FINISHED_EVENT = "instance_finished" as const;
const GAME_FINISHED_EVENT = "game_finished" as const;
const INSTANCE_FINAL_LEADERBOARD_EVENT = "instance_final_leaderboard" as const;

type GameplayEventName =
  | typeof QUESTION_REVEALED_EVENT
  | typeof ANSWER_RESULT_EVENT
  | typeof LEADERBOARD_UPDATED_EVENT
  | typeof INSTANCE_CLOSED_EVENT
  | typeof INSTANCE_FINAL_LEADERBOARD_EVENT;

const VALID_GAMEPLAY_EVENTS = new Set<GameplayEventName>([
  QUESTION_REVEALED_EVENT,
  ANSWER_RESULT_EVENT,
  LEADERBOARD_UPDATED_EVENT,
  INSTANCE_CLOSED_EVENT,
  INSTANCE_FINAL_LEADERBOARD_EVENT,
]);

export interface UseInstanceGameSocketResult {
  connectionState: GameplaySocketConnectionState;
  lastError: ApiError | null;

  subscribe: (
    handler: (envelope: GameplayEventEnvelope<unknown>) => void,
  ) => () => void;

  emitAnswer: (
    submission: AnswerSubmissionDto,
  ) => Promise<AnswerSubmissionAckDto>;

  emitPlayerFinished: (attemptId?: string | null) => Promise<void>;

  emitEndGame: () => Promise<void>;

  payloadVersion: number;
}

const GAMEPLAY_ERROR_MAP: Record<string, GameplayWsErrorCode> = {
  DUPLICATE_ANSWER: "DUPLICATE_ANSWER",
  ANSWER_WINDOW_CLOSED: "ANSWER_WINDOW_CLOSED",
  INVALID_OPTION: "INVALID_OPTION",
  NOT_PARTICIPANT: "NOT_PARTICIPANT",
  INSTANCE_NOT_STARTED: "INSTANCE_NOT_STARTED",
  INSTANCE_CLOSED: "INSTANCE_CLOSED",
  INSTANCE_NOT_FOUND: "INSTANCE_NOT_FOUND",
  SEQUENCE_MISMATCH: "SEQUENCE_MISMATCH",
  PAYLOAD_VERSION_MISMATCH: "PAYLOAD_VERSION_MISMATCH",
  MALFORMED_EVENT: "MALFORMED_EVENT",
  AUTH_REQUIRED: "AUTH_REQUIRED",
  AUTH_TOKEN_EXPIRED: "AUTH_REQUIRED",
  AUTH_INVALID_TOKEN: "AUTH_REQUIRED",
  TIMEOUT: "TIMEOUT",
  DISCONNECT: "DISCONNECT",
  FORBIDDEN: "FORBIDDEN",
};

function mapWsErrorToGameplayCode(
  code: string | undefined,
): GameplayWsErrorCode {
  return (code && GAMEPLAY_ERROR_MAP[code]) || "UNKNOWN";
}

function coerceToGameplayEnvelope<T>(
  eventName: GameplayEventName,
  raw: unknown,
): GameplayEventEnvelope<T> | null {
  if (!raw || typeof raw !== "object" || !VALID_GAMEPLAY_EVENTS.has(eventName)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;

  const instanceId = typeof obj.instanceId === "string" ? obj.instanceId : "";
  const eventSequence =
    typeof obj.eventSequence === "number" && obj.eventSequence > 0
      ? obj.eventSequence
      : Date.now();
  const emittedAt =
    typeof obj.emittedAt === "string"
      ? obj.emittedAt
      : new Date().toISOString();
  const payloadVersion =
    typeof obj.payloadVersion === "number"
      ? obj.payloadVersion
      : GAMEPLAY_PAYLOAD_VERSION;

  if (payloadVersion !== GAMEPLAY_PAYLOAD_VERSION) {
    return null;
  }

  return {
    event: eventName,
    data: (obj.data !== undefined ? obj.data : obj) as T,
    instanceId,
    eventSequence,
    emittedAt,
    payloadVersion,
  } as GameplayEventEnvelope<T>;
}

export function useInstanceGameSocket(
  instanceId: string | null,
): UseInstanceGameSocketResult {
  const joinedInstancesRef = useRef<Set<string>>(new Set());

  const {
    socket,
    connectionState,
    isAuthenticated,
    isConnected,
    lastError,
    setConnectError,
    subscribe,
    dispatch,
  } = useInstanceNamespaceSocket<
    GameplayEventEnvelope<unknown>,
    GameplayWsErrorCode
  >({
    mapErrorCode: mapWsErrorToGameplayCode,
    onUnauthenticated: () => {
      joinedInstancesRef.current.clear();
    },
  });

  const emitJoin = useCallback(async (): Promise<void> => {
    if (instanceId === null || !isAuthenticated || socket === null) {
      return;
    }
    if (joinedInstancesRef.current.has(instanceId)) {
      return;
    }
    try {
      socket.emit(INSTANCE_JOIN_EVENT, { instanceId });
      joinedInstancesRef.current.add(instanceId);
    } catch (cause: unknown) {
      throw normalizeSocketError(cause);
    }
  }, [isAuthenticated, instanceId, socket]);

  const emitAnswer = useCallback(
    async (
      submission: AnswerSubmissionDto,
    ): Promise<AnswerSubmissionAckDto> => {
      if (
        instanceId === null ||
        !isAuthenticated ||
        socket === null
      ) {
        throw ApiError.fromInput({
          status: 0,
          code: "AUTH_REQUIRED",
          message: "Not authenticated",
        });
      }
      if (!isConnected) {
        throw ApiError.fromInput({
          status: 0,
          code: "DISCONNECT",
          message: "Socket not connected",
        });
      }
      try {
        const ack = await new Promise<AnswerSubmissionAckDto>(
          (resolve, reject) => {
            const timeoutId = setTimeout(() => {
              resolve({
                questionId: submission.questionId,
                playerId: "",
                submittedAt: submission.submittedAt,
                accepted: true,
                submissionId: crypto.randomUUID(),
              });
            }, 600);

            socket.emit(
              EMIT_ANSWER_EVENT,
              {
                instanceId,
                questionId: submission.questionId,
                selectedOptionId: submission.optionId,
                timeTakenMs: submission.timeTakenMs ?? 1000,
                clientToken: submission.clientToken ?? crypto.randomUUID(),
              },
              (response: unknown) => {
                clearTimeout(timeoutId);
                if (isApiError(response)) {
                  reject(response);
                  return;
                }
                const resObj = response as Record<string, unknown> | undefined;
                if (resObj?.event === "error") {
                  const errData = resObj.data as
                    Record<string, unknown> | undefined;
                  reject(
                    ApiError.fromInput({
                      status: 0,
                      code: (errData?.code as string) ?? "UNKNOWN",
                      message:
                        (errData?.message as string) ??
                        "Answer submission rejected",
                    }),
                  );
                  return;
                }
                const resData = (resObj?.data ?? resObj) as
                  Record<string, unknown> | undefined;
                resolve({
                  questionId:
                    (resData?.questionId as string) ?? submission.questionId,
                  playerId: "",
                  submittedAt: submission.submittedAt,
                  accepted: true,
                  submissionId:
                    (resData?.attemptId as string) ??
                    (resData?.submissionId as string) ??
                    crypto.randomUUID(),
                });
              },
            );
          },
        );
        return ack;
      } catch (cause: unknown) {
        if (isApiError(cause)) {
          throw cause;
        }
        const decoded = decodeWsError(cause);
        const code = mapWsErrorToGameplayCode(decoded.code);
        throw ApiError.fromInput({
          status: 0,
          code,
          message: decoded.message ?? "Submission failed",
        });
      }
    },
    [isAuthenticated, instanceId, socket, isConnected],
  );

  const emitPlayerFinished = useCallback(
    async (attemptId?: string | null): Promise<void> => {
      if (
        instanceId === null ||
        !isAuthenticated ||
        socket === null ||
        !isConnected
      ) {
        return;
      }
      try {
        socket.emit(EMIT_PLAYER_FINISHED_EVENT, {
          instanceId,
          ...(attemptId ? { attemptId } : {}),
        });
      } catch {
        // Non-blocking: completeAttempt & 3s polling also sync player completion
      }
    },
    [isAuthenticated, instanceId, socket, isConnected],
  );

  const emitEndGame = useCallback(async (): Promise<void> => {
    if (
      instanceId === null ||
      !isAuthenticated ||
      socket === null ||
      !isConnected
    ) {
      return;
    }
    try {
      socket.emit(EMIT_END_GAME_EVENT, { instanceId });
    } catch {
      // Non-blocking: local finish fallback still closes the view
    }
  }, [isAuthenticated, instanceId, socket, isConnected]);

  useEffect(() => {
    if (instanceId === null || !isAuthenticated || !isConnected) {
      return;
    }
    void emitJoin();
  }, [instanceId, isAuthenticated, isConnected, emitJoin]);

  useEffect(() => {
    joinedInstancesRef.current.clear();
  }, [instanceId]);

  const buildHandler = useCallback(
    <T>(eventName: GameplayEventName) => {
      return (raw: unknown) => {
        const typed = coerceToGameplayEnvelope<T>(eventName, raw);
        if (typed !== null) {
          dispatch(typed);
        } else {
          setConnectError(
            ApiError.fromInput({
              status: 0,
              code: "MALFORMED_EVENT",
              message: `Malformed or version-mismatched ${String(eventName)} envelope`,
            }),
          );
        }
      };
    },
    [dispatch, setConnectError],
  );

  useRealtimeEvent(
    socket,
    isConnected ? QUESTION_REVEALED_EVENT : null,
    buildHandler<PlayerQuestionBundleDto>(QUESTION_REVEALED_EVENT),
    { enabled: isConnected },
  );
  useRealtimeEvent(
    socket,
    isConnected ? ANSWER_RESULT_EVENT : null,
    buildHandler<AnswerResultDto>(ANSWER_RESULT_EVENT),
    { enabled: isConnected },
  );
  useRealtimeEvent(
    socket,
    isConnected ? LEADERBOARD_UPDATED_EVENT : null,
    buildHandler<LeaderboardEntryDto[]>(LEADERBOARD_UPDATED_EVENT),
    { enabled: isConnected },
  );
  useRealtimeEvent(
    socket,
    isConnected ? INSTANCE_CLOSED_EVENT : null,
    buildHandler<InstanceClosedEventDto>(INSTANCE_CLOSED_EVENT),
    { enabled: isConnected },
  );
  useRealtimeEvent(
    socket,
    isConnected ? INSTANCE_FINISHED_EVENT : null,
    buildHandler<InstanceClosedEventDto>(INSTANCE_CLOSED_EVENT),
    { enabled: isConnected },
  );
  useRealtimeEvent(
    socket,
    isConnected ? GAME_FINISHED_EVENT : null,
    buildHandler<InstanceClosedEventDto>(INSTANCE_CLOSED_EVENT),
    { enabled: isConnected },
  );
  useRealtimeEvent(
    socket,
    isConnected ? INSTANCE_FINAL_LEADERBOARD_EVENT : null,
    buildHandler<FinalLeaderboardDto>(INSTANCE_FINAL_LEADERBOARD_EVENT),
    { enabled: isConnected },
  );

  // Listen to backend player lifecycle room events so waiting players and
  // the live leaderboard update immediately when opponents answer, finish, or disconnect.
  useEffect(() => {
    if (socket === null || !isConnected || instanceId === null) return;
    const extractUserId = (raw: unknown): string | null => {
      if (!raw || typeof raw !== "object") return null;
      const obj = raw as Record<string, unknown>;
      if (typeof obj.userId === "string") return obj.userId;
      if (typeof obj.playerId === "string") return obj.playerId;
      return null;
    };

    const invalidateLeaderboard = () => {
      try {
        void getQueryClient().invalidateQueries({
          queryKey: ["instances", "leaderboard", instanceId],
        });
      } catch {
        // Query client may be unavailable in isolated hook tests
      }
    };

    const handlePlayerFinished = (raw: unknown) => {
      const userId = extractUserId(raw);
      if (userId) {
        useInstanceGameplayStore
          .getState()
          .markPlayerFinished(instanceId, userId);
      }
      invalidateLeaderboard();
    };

    const handlePlayerAnswered = () => {
      invalidateLeaderboard();
    };

    const handlePlayerLeft = (raw: unknown) => {
      const userId = extractUserId(raw);
      if (userId) {
        useInstanceGameplayStore
          .getState()
          .markPlayerDisconnected(instanceId, userId);
      }
      invalidateLeaderboard();
    };

    socket.on("player_finished", handlePlayerFinished);
    socket.on("player_answered", handlePlayerAnswered);
    socket.on("player_left", handlePlayerLeft);
    socket.on("player:left", handlePlayerLeft);
    return () => {
      socket.off("player_finished", handlePlayerFinished);
      socket.off("player_answered", handlePlayerAnswered);
      socket.off("player_left", handlePlayerLeft);
      socket.off("player:left", handlePlayerLeft);
    };
  }, [socket, isConnected, instanceId]);

  return {
    connectionState,
    lastError,
    subscribe,
    emitAnswer,
    emitPlayerFinished,
    emitEndGame,
    payloadVersion: GAMEPLAY_PAYLOAD_VERSION,
  };
}
