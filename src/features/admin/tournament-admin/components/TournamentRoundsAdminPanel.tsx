"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { Loader2, Plus } from "lucide-react";

import { getQueryClient } from "@/providers/QueryProvider";
import { pushErrorToast } from "@/lib/toast";
import { DEFAULT_TOAST_DURATION_MS, useToast } from "@/providers/ToastProvider";

import { useCreateTournamentRound } from "@/features/admin/tournament-admin/hooks/useCreateTournamentRound";
import {
  getQuizVersions,
  listQuizzes,
} from "@/features/quizzes/services/quizzes.service";

import { DateTimeInput, parseDateTimeInput } from "@/components/primitives";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

import type {
  QuizListItemDto,
  TournamentRoundResponseDto,
} from "@/lib/api/generated/schemas";

export interface TournamentRoundsAdminPanelProps {
  tournamentId: string;
  rounds: readonly TournamentRoundResponseDto[];
  onRoundCreated?: () => void;
}

export function TournamentRoundsAdminPanel({
  tournamentId,
  rounds,
  onRoundCreated,
}: TournamentRoundsAdminPanelProps): React.ReactElement {
  const toast = useToast();
  const { createRound, isPending, error } = useCreateTournamentRound();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedQuizId, setSelectedQuizId] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [isElimination, setIsElimination] = useState(false);
  const [resolvingVersion, setResolvingVersion] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const { data: quizzes = [], isLoading: isLoadingQuizzes } = useQuery(
    {
      queryKey: ["admin", "tournaments", "published-quizzes-picker"],
      queryFn: async (): Promise<QuizListItemDto[]> => {
        const res = await listQuizzes({ limit: 50 });
        return res.data ?? [];
      },
      staleTime: 60_000,
    },
    getQueryClient(),
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLocalError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError("Round name is required.");
      return;
    }
    if (!selectedQuizId) {
      setLocalError("Please select a quiz for this round.");
      return;
    }

    const parsedStart = startAt.trim() ? parseDateTimeInput(startAt) : null;
    const parsedEnd = endAt.trim() ? parseDateTimeInput(endAt) : null;
    if (startAt.trim() && !parsedStart) {
      setLocalError("Invalid start date/time format.");
      return;
    }
    if (endAt.trim() && !parsedEnd) {
      setLocalError("Invalid end date/time format.");
      return;
    }

    setResolvingVersion(true);
    try {
      const versionsRes = await getQuizVersions(selectedQuizId);
      const versions = versionsRes.data ?? [];
      const published =
        versions.find((v) => v.status === "published") ?? versions[0];
      if (!published?.versionId) {
        setLocalError(
          "Selected quiz does not have a published version available.",
        );
        return;
      }

      const mins = Number(durationMinutes);
      await createRound(tournamentId, {
        name: trimmedName,
        ...(description.trim() ? { description: description.trim() } : {}),
        quizVersionId: String(published.versionId),
        ...(parsedStart ? { startAt: parsedStart.toISOString() } : {}),
        ...(parsedEnd ? { endAt: parsedEnd.toISOString() } : {}),
        ...(Number.isFinite(mins) && mins > 0
          ? { durationMs: Math.round(mins * 60_000) }
          : {}),
        isElimination,
      } as import("@/lib/api/generated/schemas").CreateTournamentRoundDto);

      toast.push({
        title: "Round added",
        body: `"${trimmedName}" has been added to the tournament.`,
        durationMs: DEFAULT_TOAST_DURATION_MS,
        variant: "success",
      });

      setName("");
      setDescription("");
      setSelectedQuizId("");
      setStartAt("");
      setEndAt("");
      setDurationMinutes("");
      setIsElimination(false);
      onRoundCreated?.();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Failed to create round.",
      );
      pushErrorToast(toast, err, "Couldn't add tournament round");
    } finally {
      setResolvingVersion(false);
    }
  };

  const submitting = isPending || resolvingVersion;

  return (
    <section
      aria-label="Manage tournament rounds"
      className="mt-6 border-t border-border/70 pt-6 space-y-4"
      data-testid="tournament-rounds-admin-panel"
    >
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          Tournament Rounds ({rounds.length})
        </h3>
        <p className="text-xs text-muted-foreground">
          Configure rounds and assign a published quiz to each stage.
        </p>
      </div>

      {rounds.length > 0 ? (
        <ul className="space-y-2">
          {[...rounds]
            .sort((a, b) => a.roundNumber - b.roundNumber)
            .map((round) => (
              <li
                key={round.roundId}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-muted-foreground mr-2 tabular-nums">
                    R{round.roundNumber}
                  </span>
                  <span className="font-medium text-foreground">
                    {round.name}
                  </span>
                </div>
                <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] capitalize text-muted-foreground">
                  {String(round.status)}
                </span>
              </li>
            ))}
        </ul>
      ) : null}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-3 rounded-xl border border-border/70 bg-card p-4"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Add new round
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="round-name">Round name</Label>
            <Input
              id="round-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Quarterfinals"
              disabled={submitting}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="round-quiz">Quiz</Label>
            <select
              id="round-quiz"
              value={selectedQuizId}
              onChange={(e) => setSelectedQuizId(e.target.value)}
              disabled={submitting || isLoadingQuizzes}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
            >
              <option value="">
                {isLoadingQuizzes ? "Loading quizzes…" : "Select a published quiz…"}
              </option>
              {quizzes.map((quiz) => (
                <option key={quiz.quizId} value={quiz.quizId}>
                  {quiz.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="round-description">Description (optional)</Label>
          <Input
            id="round-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary for participants"
            disabled={submitting}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="round-start-at">Start time (optional)</Label>
            <DateTimeInput
              id="round-start-at"
              value={startAt}
              onChange={setStartAt}
              disabled={submitting}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="round-end-at">End time (optional)</Label>
            <DateTimeInput
              id="round-end-at"
              value={endAt}
              onChange={setEndAt}
              disabled={submitting}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 items-end">
          <div className="space-y-1">
            <Label htmlFor="round-duration">Duration in minutes (optional)</Label>
            <Input
              id="round-duration"
              type="number"
              min={1}
              max={1440}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="e.g. 15"
              disabled={submitting}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-foreground pb-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isElimination}
              onChange={(e) => setIsElimination(e.target.checked)}
              disabled={submitting}
              className="h-4 w-4 rounded border-border"
            />
            Elimination round (wrong answers eliminate)
          </label>
        </div>

        {localError || error ? (
          <p className="text-xs text-destructive" role="alert">
            {localError ?? error?.message}
          </p>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            disabled={submitting}
            className="gap-1.5"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Adding round…
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Round
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}
