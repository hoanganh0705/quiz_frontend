"use client";

import type React from "react";
import { useCallback, useMemo, useState } from "react";

import { Loader2 } from "lucide-react";

import { AuditActionShell } from "@/features/admin/components/AuditActionShell";
import { RequestIdBanner } from "@/features/admin/components/RequestIdBanner";
import { useCreateTournament } from "@/features/admin/tournament-admin/hooks/useCreateTournament";

import { parseDateTimeInput } from "@/components/primitives";
import { Button } from "@/components/ui/Button";

import { TournamentFormFields } from "./TournamentFormFields";
import {
  ONE_DAY_MS,
  buildTournamentCreatePayload,
  indexIssuesByField,
  resolveTournamentInlineError,
  validateTournamentForm,
} from "./tournament-form-shared";

import type { TournamentDto } from "../admin-tournament-types";
import type {
  TournamentFormState,
  TournamentValidationIssue,
} from "./tournament-form-shared";

const INITIAL_FORM_STATE: TournamentFormState = {
  title: "",
  description: "",
  difficulty: "medium",
  prize: "",
  startAt: "",
  endAt: "",
  maxParticipants: "",
  categoryId: "",
};

export interface TournamentCreateFormProps {
  onSuccess: (tournament: TournamentDto) => void;

  onCancel: () => void;
}

export function TournamentCreateForm({
  onSuccess,
  onCancel,
}: TournamentCreateFormProps): React.ReactElement {
  const { create, error, isPending } = useCreateTournament();

  const [referenceNowMs] = useState<number>(() => Date.now());
  const [state, setState] = useState<TournamentFormState>(INITIAL_FORM_STATE);
  const [touched, setTouched] = useState<boolean>(false);
  const [successHandled, setSuccessHandled] = useState<boolean>(false);

  const minStartDateTime = useMemo(
    () => new Date(referenceNowMs + ONE_DAY_MS),
    [referenceNowMs],
  );

  const parsedStartAt = useMemo(
    () => parseDateTimeInput(state.startAt),
    [state.startAt],
  );

  const issues = useMemo<ReadonlyArray<TournamentValidationIssue>>(
    () =>
      validateTournamentForm(state, {
        nowMs: referenceNowMs,
        requireStartLeadTime: true,
      }),
    [state, referenceNowMs],
  );
  const issuesByField = useMemo(() => indexIssuesByField(issues), [issues]);

  const isValid = issues.length === 0;

  const updateField = useCallback(
    <K extends keyof TournamentFormState>(
      field: K,
      value: TournamentFormState[K],
    ) => {
      setState((prev) => ({ ...prev, [field]: value }));
    },
    [],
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

  const inlineErrorMessage =
    error !== null ? resolveTournamentInlineError(error) : null;
  const showRequestIdBanner =
    error !== null && inlineErrorMessage === null && error.requestId.length > 0;

  return (
    <AuditActionShell
      action="tournament.create"
      before={state}
      redactFields={["description", "prize"]}
      mutate={async () => {
        if (!isValid) {
          setTouched(true);
          throw new Error("Form is invalid");
        }
        const payload = buildTournamentCreatePayload(state);
        if (payload === null) {
          setTouched(true);
          throw new Error("Form is invalid");
        }
        return create(payload);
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
              if (!isValid || submitting) return;
              await shell.retry();
            }}
            data-testid="tournament-create-form"
            noValidate
          >
            <TournamentFormFields
              mode="create"
              state={state}
              touched={touched}
              issuesByField={issuesByField}
              submitting={submitting}
              minStartDateTime={minStartDateTime}
              parsedStartAt={parsedStartAt}
              startAtHint="Must be at least 1 day after today (YYYY-MM-DD HH:mm)."
              titlePlaceholder="Spring Cup"
              descriptionPlaceholder="Tournament description (optional)"
              prizePlaceholder="Prize description (optional)"
              onFieldChange={updateField}
            />

            {inlineErrorMessage !== null ? (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                data-testid="tournament-create-form-error"
              >
                <p className="font-semibold">Could not create the tournament</p>
                <p className="mt-1">{inlineErrorMessage}</p>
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
                data-testid="tournament-create-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="default"
                disabled={submitting}
                className="gap-2"
                data-testid="tournament-create-submit"
              >
                {submitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Creating…
                  </>
                ) : (
                  "Create tournament"
                )}
              </Button>
            </div>
          </form>
        );
      }}
    </AuditActionShell>
  );
}
