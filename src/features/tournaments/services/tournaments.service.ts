import * as Sentry from "@sentry/nextjs";

import { getTournaments, unwrapEnvelope } from "@/lib/api";

import type {
  CreateTournamentDto,
  CreateTournamentRoundDto,
  TournamentControllerGetLeaderboardParams,
  TournamentControllerGetTournamentParticipantsParams,
  TournamentControllerListTournamentsParams,
  UpdateTournamentDto,
} from "@/lib/api/generated/schemas";

export type { TournamentControllerListTournamentsParams as ListTournamentsParams } from "@/lib/api/generated/schemas";

export async function listTournaments(
  params?: TournamentControllerListTournamentsParams,
) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: "tournaments.listTournaments",
  });
  return getTournaments().tournamentControllerListTournaments(params);
}

export async function getTournament(id: string) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.getTournament(${id})`,
  });
  return getTournaments().tournamentControllerGetTournamentById(id);
}

export async function getTournamentLeaderboard(
  id: string,
  params?: TournamentControllerGetLeaderboardParams,
) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.getTournamentLeaderboard(${id})`,
  });
  return getTournaments().tournamentControllerGetLeaderboard(id, params);
}

export async function registerForTournament(id: string) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.registerForTournament(${id})`,
  });
  return getTournaments().tournamentControllerRegisterForTournament(id);
}

export async function startRoundAttempt(tournamentId: string, roundId: string) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.startRoundAttempt(${tournamentId}, ${roundId})`,
  });
  return getTournaments().tournamentControllerStartRoundAttempt(
    tournamentId,
    roundId,
  );
}

export async function createTournament(params: CreateTournamentDto) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: "tournaments.createTournament",
  });
  return getTournaments().tournamentControllerCreateTournament(params);
}

export async function getTournamentParticipants(
  id: string,
  params?: TournamentControllerGetTournamentParticipantsParams,
) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.getTournamentParticipants(${id})`,
  });
  const response =
    await getTournaments().tournamentControllerGetTournamentParticipants(
      id,
      params,
    );
  return unwrapEnvelope(
    response,
    "Tournament participants response missing data envelope",
  );
}

export async function getTournamentStats(id: string) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.getTournamentStats(${id})`,
  });
  const response =
    await getTournaments().tournamentControllerGetTournamentStats(id);
  return unwrapEnvelope(
    response,
    "Tournament stats response missing data envelope",
  );
}

export async function createTournamentRound(
  id: string,
  params: CreateTournamentRoundDto,
) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.createTournamentRound(${id})`,
  });
  const response =
    await getTournaments().tournamentControllerCreateTournamentRound(
      id,
      params,
    );
  return unwrapEnvelope(
    response,
    "Create tournament round response missing data envelope",
  );
}

export async function withdrawFromTournament(id: string) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.withdrawFromTournament(${id})`,
  });
  const response =
    await getTournaments().tournamentControllerWithdrawFromTournament(id);
  return unwrapEnvelope(
    response,
    "Withdraw from tournament response missing data envelope",
  );
}

export async function updateTournament(
  id: string,
  params: UpdateTournamentDto,
) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.updateTournament(${id})`,
  });
  const response =
    await getTournaments().tournamentControllerUpdateTournament(id, params);
  return unwrapEnvelope(
    response,
    "Update tournament response missing data envelope",
  );
}

export async function deleteTournament(id: string) {
  Sentry.addBreadcrumb({
    category: "tournaments:service",
    message: `tournaments.deleteTournament(${id})`,
  });
  const response =
    await getTournaments().tournamentControllerSoftDeleteTournament(id);
  return unwrapEnvelope(
    response,
    "Delete tournament response missing data envelope",
  );
}
