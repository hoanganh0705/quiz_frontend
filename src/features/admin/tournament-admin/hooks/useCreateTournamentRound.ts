"use client";

import { useMutation } from "@tanstack/react-query";

import { getQueryClient } from "@/providers/QueryProvider";

import { ApiError, coerceToApiError } from "@/lib/api";

import { createTournamentRound } from "@/features/tournaments/services/tournaments.service";
import { TOURNAMENT_CACHE_KEYS } from "@/features/tournaments/types/tournament.types";

import type {
  CreateTournamentRoundDto,
  TournamentRoundResponseDto,
} from "@/lib/api/generated/schemas";

export interface UseCreateTournamentRoundResult {
  createRound: (
    tournamentId: string,
    payload: CreateTournamentRoundDto,
  ) => Promise<TournamentRoundResponseDto | undefined>;
  isPending: boolean;
  error: ApiError | null;
}

export function useCreateTournamentRound(): UseCreateTournamentRoundResult {
  const queryClient = getQueryClient();

  const mutation = useMutation(
    {
      mutationFn: async ({
        tournamentId,
        payload,
      }: {
        tournamentId: string;
        payload: CreateTournamentRoundDto;
      }) => createTournamentRound(tournamentId, payload),
      onSuccess: (_data, variables) => {
        void queryClient.invalidateQueries({
          queryKey: [TOURNAMENT_CACHE_KEYS.detail(variables.tournamentId)],
        });
        void queryClient.invalidateQueries({
          queryKey: ["admin", "tournaments"],
        });
      },
    },
    queryClient,
  );

  return {
    createRound: (tournamentId, payload) =>
      mutation.mutateAsync({ tournamentId, payload }),
    isPending: mutation.isPending,
    error: mutation.error ? coerceToApiError(mutation.error) : null,
  };
}
