"use client";

import { useMutation } from "@tanstack/react-query";

import { getQueryClient } from "@/providers/QueryProvider";

import { ApiError, coerceToApiError } from "@/lib/api";

import { startRoundAttempt } from "@/features/tournaments/services/tournaments.service";
import { TOURNAMENT_CACHE_KEYS } from "@/features/tournaments/types/tournament.types";

import type { StartTournamentAttemptResponseDto } from "@/lib/api/generated/schemas";

export interface UseStartRoundAttemptResult {
  start: (
    tournamentId: string,
    roundId: string,
  ) => Promise<StartTournamentAttemptResponseDto | null>;
  isPending: boolean;
  error: ApiError | null;
}

export function useStartRoundAttempt(): UseStartRoundAttemptResult {
  const queryClient = getQueryClient();

  const mutation = useMutation(
    {
      mutationFn: async ({
        tournamentId,
        roundId,
      }: {
        tournamentId: string;
        roundId: string;
      }) => {
        const res = await startRoundAttempt(tournamentId, roundId);
        return res.data ?? null;
      },
      onSuccess: (_data, variables) => {
        void queryClient.invalidateQueries({
          queryKey: [TOURNAMENT_CACHE_KEYS.detail(variables.tournamentId)],
        });
      },
    },
    queryClient,
  );

  return {
    start: (tournamentId, roundId) =>
      mutation.mutateAsync({ tournamentId, roundId }),
    isPending: mutation.isPending,
    error: mutation.error ? coerceToApiError(mutation.error) : null,
  };
}
