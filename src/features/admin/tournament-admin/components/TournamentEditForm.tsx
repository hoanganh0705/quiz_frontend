"use client";

import type React from "react";
import { useCallback, useMemo, useState } from "react";

import { Loader2 } from "lucide-react";

import { AuditActionShell } from "@/features/admin/components/AuditActionShell";
import { RequestIdBanner } from "@/features/admin/components/RequestIdBanner";
import { useTournament } from "@/features/admin/tournament-admin/hooks/useTournament";
import { useUpdateTournament } from "@/features/admin/tournament-admin/hooks/useUpdateTournament";
import { isTournamentStartedForEdit } from "@/features/admin/tournament-admin/tournament-id-validation";

import { formatDateTimeInput, parseDateTimeInput } from "@/components/primitives";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import { TournamentFormFields } from "./TournamentFormFields";
import { TournamentRoundsAdminPanel } from "./TournamentRoundsAdminPanel";
import {
  ONE_DAY_MS,
  buildTournamentUpdatePayload,
  indexIssuesByField,
  resolveTournamentInlineError,
  validateTournamentForm,
} from "./tournament-form-shared";

import type { TournamentDto } from "../admin-tournament-types";
import type {
  TournamentFormState,
  TournamentValidationIssue,
} from "./tournament-form-shared";

function initialFormState(tournament: TournamentDto): TournamentFormState {
  return {
    title: tournament.title,
    description: tournament.description ?? "",
    difficulty: tournament.difficulty,
    prize: tournament.prize ?? "",
    startAt: formatDateTimeInput(tournament.startAt),
    endAt: formatDateTimeInput(tournament.endAt),
    maxParticipants:
      tournament.maxParticipants !== null &&
      tournament.maxParticipants !== undefined
        ? String(tournament.maxParticipants)
        : "",
    categoryId: tournament.categoryId ?? "",
  };
}

function isFormStateEqual(
  a: TournamentFormState,
  b: TournamentFormState,
): boolean {
  return (
    a.title === b.title &&
    a.description === b.description &&
    a.difficulty === b.difficulty &&
    a.prize === b.prize &&
    a.startAt === b.startAt &&
    a.endAt === b.endAt &&
    a.maxParticipants === b.maxParticipants &&
    a.categoryId === b.categoryId
  );
}

export interface TournamentEditFormProps {
  tournamentId: string;

  onSuccess: (tournament: TournamentDto) => void;

  onCancel: () => void;
}

export function TournamentEditForm({
  tournamentId,
  onSuccess,
  onCancel,
}: TournamentEditFormProps): React.ReactElement {
  const {
    tournament,
    isLoading: isPrefilling,
    error: prefetchError,
  } = useTournament(tournamentId);
  const { update, error, isPending } = useUpdateTournament();

  const [referenceNowMs] = useState<number>(() => Date.now());
  const baseState = useMemo<TournamentFormState | null>(
    () => (tournament !== null ? initialFormState(tournament) : null),
    [tournament],
  );
  const [draft, setDraft] = useState<TournamentFormState | null>(null);
  const state = draft ?? baseState;
  const [touched, setTouched] = useState<boolean>(false);
  const [successHandled, setSuccessHandled] = useState<boolean>(false);

  const startAtChanged =
    state !== null && baseState !== null && state.startAt !== baseState.startAt;

  const minStartDateTime = useMemo(
    () => new Date(referenceNowMs + (startAtChanged ? ONE_DAY_MS : 0)),
    [referenceNowMs, startAtChanged],
  );

  const parsedStartAt = useMemo(
    () => (state !== null ? parseDateTimeInput(state.startAt) : null),
    [state],
  );

  const issues = useMemo<ReadonlyArray<TournamentValidationIssue>>(
    () =>
      state !== null
        ? validateTournamentForm(state, {
            nowMs: referenceNowMs,
            requireStartLeadTime: startAtChanged,
          })
        : [],
    [state, referenceNowMs, startAtChanged],
  );
  const issuesByField = useMemo(() => indexIssuesByField(issues), [issues]);

  const isValid = state !== null && issues.length === 0;
  const isDirty =
    state !== null && baseState !== null && !isFormStateEqual(state, baseState);
  const started = tournament !== null && isTournamentStartedForEdit(tournament);

  const updateField = useCallback(
    <K extends keyof TournamentFormState>(
      field: K,
      value: TournamentFormState[K],
    ) => {
      setDraft((prev) => {
        const current = prev ?? baseState;
        return current === null ? null : { ...current, [field]: value };
      });
    },
    [baseState],
  );

  const handleBreadcrumb = useCallback(
    (breadcrumb: unknown) => {
      if (successHandled) return;
      if (
        typeof breadcrumb === "object" &&
        breadcrumb !== null &&
        "status" in breadcrumb &&
        (breadcrumb as { status?: string }).status === "success"
      ) {
        const payload = (breadcrumb as unknown as { after: TournamentDto })
          .after;
        if (payload !== undefined && payload !== null) {
          setSuccessHandled(true);
          onSuccess(payload);
        }
      }
    },
    [onSuccess, successHandled],
  );

  if (prefetchError !== null && prefetchError.code === "TOURNAMENT_NOT_FOUND") {
    return (
      <div
        role="alert"
        className="space-y-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300"
        data-testid="tournament-edit-not-found"
      >
        <p className="font-semibold">Tournament not found</p>
        <p>
          This tournament no longer exists. It may have been deleted by another
          admin.
        </p>
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            data-testid="tournament-edit-not-found-close"
          >
            Close
          </Button>
        </div>
      </div>
    );
  }

  if (
    prefetchError !== null &&
    prefetchError.code === "ADMIN_FORBIDDEN" &&
    prefetchError.requestId.length > 0
  ) {
    return (
      <div
        className="space-y-3"
        data-testid="tournament-edit-form-prefetch-forbidden"
      >
        <RequestIdBanner error={prefetchError} />
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            data-testid="tournament-edit-prefetch-forbidden-close"
          >
            Close
          </Button>
        </div>
      </div>
    );
  }

  if (prefetchError !== null) {
    return (
      <div
        role="alert"
        className="space-y-3 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        data-testid="tournament-edit-form-prefetch-error"
      >
        <p className="font-semibold">Could not load the tournament</p>
        <p>{prefetchError.message}</p>
        {prefetchError.requestId.length > 0 ? (
          <RequestIdBanner error={prefetchError} />
        ) : null}
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            data-testid="tournament-edit-prefetch-error-close"
          >
            Close
          </Button>
        </div>
      </div>
    );
  }

  if (isPrefilling || state === null) {
    return (
      <div
        className="space-y-4"
        role="status"
        data-testid="tournament-edit-form-loading"
        aria-busy="true"
        aria-label="Loading tournament details"
      >
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    );
  }

  if (started) {
    return (
      <div
        role="alert"
        className="space-y-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300"
        data-testid="tournament-edit-already-started"
      >
        <p className="font-semibold">Tournament already started</p>
        <p>This tournament has already started and cannot be edited.</p>
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            data-testid="tournament-edit-already-started-close"
          >
            Close
          </Button>
        </div>
      </div>
    );
  }

  const inlineErrorMessage =
    error !== null ? resolveTournamentInlineError(error) : null;
  const showRequestIdBanner =
    error !== null &&
    inlineErrorMessage === null &&
    error.code !== "TOURNAMENT_ALREADY_STARTED" &&
    error.code !== "TOURNAMENT_NOT_FOUND" &&
    error.requestId.length > 0;
  const showAlreadyStartedNotice =
    error !== null && error.code === "TOURNAMENT_ALREADY_STARTED";
  const categoryNameFallback =
    tournament !== null && "categoryName" in tournament
      ? ((tournament as { categoryName?: string | null }).categoryName ?? null)
      : null;

  return (
    <>
    <AuditActionShell
      action="tournament.update"
      before={{ id: tournamentId, input: state }}
      redactFields={["description", "prize"]}
      mutate={async () => {
        if (!isValid) {
          setTouched(true);
          throw new Error("Form is invalid");
        }
        const payload = buildTournamentUpdatePayload(
          state,
          tournament?.categoryId ?? null,
        );
        if (payload === null) {
          setTouched(true);
          throw new Error("Form is invalid");
        }
        return update(tournamentId, payload);
      }}
      onBreadcrumb={handleBreadcrumb}
    >
      {(shell) => {
        const submitting = shell.isPending || isPending;
        return (
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setTouched(true);
              if (!isValid || !isDirty || submitting) return;
              await shell.retry();
            }}
            data-testid="tournament-edit-form"
            noValidate
          >
            <TournamentFormFields
              mode="edit"
              state={state}
              touched={touched}
              issuesByField={issuesByField}
              submitting={submitting}
              minStartDateTime={minStartDateTime}
              parsedStartAt={parsedStartAt}
              startAtHint="Format: YYYY-MM-DD HH:mm (rescheduling requires ≥ 1 day lead time)."
              fallbackCategoryName={categoryNameFallback}
              onFieldChange={updateField}
            />

            {inlineErrorMessage !== null ? (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                data-testid="tournament-edit-form-error"
              >
                <p className="font-semibold">Could not save the tournament</p>
                <p className="mt-1">{inlineErrorMessage}</p>
              </div>
            ) : null}

            {showAlreadyStartedNotice ? (
              <div
                role="alert"
                className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
                data-testid="tournament-edit-already-started-notice"
              >
                <p className="font-semibold">Tournament already started</p>
                <p className="mt-1">
                  The tournament started while you were editing. The form
                  reverts to the prefilled state.
                </p>
              </div>
            ) : null}

            {showRequestIdBanner && error !== null ? (
              <RequestIdBanner error={error} />
            ) : null}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={submitting}
                data-testid="tournament-edit-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="default"
                disabled={!isDirty || submitting}
                className="gap-2"
                data-testid="tournament-edit-submit"
              >
                {submitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>
          </form>
        );
      }}
    </AuditActionShell>
    <TournamentRoundsAdminPanel
      tournamentId={tournamentId}
      rounds={
        (
          tournament as {
            rounds?: import("@/lib/api/generated/schemas").TournamentRoundResponseDto[];
          } | null
        )?.rounds ?? []
      }
    />
    </>
  );
}
