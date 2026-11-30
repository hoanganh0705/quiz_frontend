import { getUserCopy } from "@/lib/api/error-codes";

import { parseDateTimeInput } from "@/components/primitives/form";

import type {
  TournamentCreateDto,
  TournamentUpdateDto,
} from "../admin-tournament-types";
import type { ApiError } from "@/lib/api/core/ApiError";

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface TournamentFormState {
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  prize: string;
  startAt: string;
  endAt: string;
  maxParticipants: string;
  categoryId: string;
}

export interface TournamentValidationIssue {
  readonly field: keyof TournamentFormState;
  readonly message: string;
}

export const TOURNAMENT_DIFFICULTY_OPTIONS: ReadonlyArray<{
  value: "easy" | "medium" | "hard";
  label: string;
}> = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export interface ValidateTournamentFormOptions {
  nowMs: number;
  requireStartLeadTime: boolean;
}

export function validateTournamentForm(
  state: TournamentFormState,
  options: ValidateTournamentFormOptions,
): ReadonlyArray<TournamentValidationIssue> {
  const issues: TournamentValidationIssue[] = [];

  if (state.title.trim().length === 0) {
    issues.push({ field: "title", message: "Title is required." });
  } else if (state.title.trim().length > 255) {
    issues.push({
      field: "title",
      message: "Title must be 255 characters or fewer.",
    });
  }

  if (state.description.length > 2000) {
    issues.push({
      field: "description",
      message: "Description must be 2000 characters or fewer.",
    });
  }

  if (state.prize.length > 1000) {
    issues.push({
      field: "prize",
      message: "Prize description must be 1000 characters or fewer.",
    });
  }

  const startAt = parseDateTimeInput(state.startAt);
  if (state.startAt.trim().length === 0) {
    issues.push({
      field: "startAt",
      message: "Start time is required.",
    });
  } else if (startAt === null) {
    issues.push({
      field: "startAt",
      message: "Enter a valid start time (YYYY-MM-DD HH:mm).",
    });
  } else if (
    options.requireStartLeadTime &&
    startAt.getTime() < options.nowMs + ONE_DAY_MS
  ) {
    issues.push({
      field: "startAt",
      message: "Start time must be at least 1 day (24 hours) after today.",
    });
  } else if (!options.requireStartLeadTime && startAt.getTime() <= options.nowMs) {
    issues.push({
      field: "startAt",
      message: "Start time must be in the future.",
    });
  }

  const endAt = parseDateTimeInput(state.endAt);
  if (state.endAt.trim().length === 0) {
    issues.push({
      field: "endAt",
      message: "End time is required.",
    });
  } else if (endAt === null) {
    issues.push({
      field: "endAt",
      message: "Enter a valid end time (YYYY-MM-DD HH:mm).",
    });
  } else if (startAt !== null && endAt.getTime() <= startAt.getTime()) {
    issues.push({
      field: "endAt",
      message: "End time must be after start time.",
    });
  }

  if (state.maxParticipants.length > 0) {
    const parsed = Number.parseInt(state.maxParticipants, 10);
    if (Number.isNaN(parsed) || parsed < 2) {
      issues.push({
        field: "maxParticipants",
        message: "Maximum participants must be a number ≥ 2.",
      });
    }
  }

  if (state.categoryId.length > 0 && !UUID_RE.test(state.categoryId)) {
    issues.push({
      field: "categoryId",
      message: "Please select a valid category.",
    });
  }

  return issues;
}

export function buildTournamentCreatePayload(
  state: TournamentFormState,
): TournamentCreateDto | null {
  const title = state.title.trim();
  if (title.length === 0) return null;
  const startAt = parseDateTimeInput(state.startAt);
  const endAt = parseDateTimeInput(state.endAt);
  if (startAt === null || endAt === null) return null;
  if (startAt.getTime() >= endAt.getTime()) return null;

  const payload: TournamentCreateDto = {
    title,
    difficulty: state.difficulty,
    startAt: startAt.toISOString(),
    endAt: endAt.toISOString(),
  };

  if (state.description.length > 0) {
    payload.description =
      state.description as unknown as TournamentCreateDto["description"];
  }
  if (state.prize.length > 0) {
    payload.prize = state.prize as unknown as TournamentCreateDto["prize"];
  }
  if (state.maxParticipants.length > 0) {
    const parsed = Number.parseInt(state.maxParticipants, 10);
    if (!Number.isNaN(parsed) && parsed >= 2) {
      payload.maxParticipants = parsed;
    }
  }
  if (state.categoryId.length > 0 && UUID_RE.test(state.categoryId)) {
    payload.categoryId = state.categoryId;
  }

  return payload;
}

export function buildTournamentUpdatePayload(
  state: TournamentFormState,
  initialCategoryId?: string | null,
): TournamentUpdateDto | null {
  const title = state.title.trim();
  if (title.length === 0) return null;
  const startAt = parseDateTimeInput(state.startAt);
  const endAt = parseDateTimeInput(state.endAt);
  if (startAt === null || endAt === null) return null;
  if (startAt.getTime() >= endAt.getTime()) return null;

  const payload: TournamentUpdateDto = {
    title,
    difficulty: state.difficulty,
    startAt: startAt.toISOString(),
    endAt: endAt.toISOString(),
  };

  if (state.description.length > 0) {
    payload.description =
      state.description as unknown as TournamentUpdateDto["description"];
  }
  if (state.prize.length > 0) {
    payload.prize = state.prize as unknown as TournamentUpdateDto["prize"];
  }
  if (state.maxParticipants.length > 0) {
    const parsed = Number.parseInt(state.maxParticipants, 10);
    if (!Number.isNaN(parsed) && parsed >= 2) {
      payload.maxParticipants = parsed;
    }
  }
  if (state.categoryId.length > 0 && UUID_RE.test(state.categoryId)) {
    payload.categoryId = state.categoryId;
  } else if (
    state.categoryId.length === 0 &&
    typeof initialCategoryId === "string" &&
    initialCategoryId.length > 0
  ) {
    payload.categoryId = null as unknown as string;
  }

  return payload;
}

export function resolveTournamentInlineError(error: ApiError): string | null {
  const code = error.code as string;
  if (code === "TOURNAMENT_VALIDATION") {
    return error.message.trim().length > 0
      ? error.message
      : getUserCopy("TOURNAMENT_VALIDATION").body;
  }
  if (code === "TOURNAMENT_CONFLICT" || code === "TOURNAMENT_SLUG_CONFLICT") {
    return "A tournament with this title already exists. Please choose a different title.";
  }
  return null;
}

export function indexIssuesByField(
  issues: ReadonlyArray<TournamentValidationIssue>,
): Partial<Record<keyof TournamentFormState, string>> {
  const map: Partial<Record<keyof TournamentFormState, string>> = {};
  for (const issue of issues) {
    if (map[issue.field] === undefined) {
      map[issue.field] = issue.message;
    }
  }
  return map;
}
