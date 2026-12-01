"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Clock, Flame, Loader2, Play, Trophy } from "lucide-react";

import { DEFAULT_TOAST_DURATION_MS, useToast } from "@/providers/ToastProvider";

import { useStartRoundAttempt } from "@/features/tournaments/hooks/useStartRoundAttempt";

import { Button } from "@/components/ui/Button";

import type { TournamentRoundResponseDto } from "@/lib/api/generated/schemas";

export interface TournamentRoundsSectionProps {
  tournamentId: string;
  rounds: readonly TournamentRoundResponseDto[];
  isRegistered: boolean;
  tournamentStatus: string;
}

const ROUND_STATUS_BADGE: Record<string, string> = {
  open: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  active:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  ongoing:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  scheduled:
    "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  upcoming:
    "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  completed: "bg-muted text-muted-foreground border-border",
  closed: "bg-muted text-muted-foreground border-border",
};

function formatRoundWindow(
  startAt?: string | null,
  endAt?: string | null,
): string | null {
  if (!startAt && !endAt) return null;
  const fmt = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };
  if (startAt && endAt) return `${fmt(startAt)} – ${fmt(endAt)}`;
  if (startAt) return `Starts ${fmt(startAt)}`;
  return `Ends ${fmt(endAt!)}`;
}

function formatDurationMinutes(durationMs?: number | null): string | null {
  if (!durationMs || durationMs <= 0) return null;
  const mins = Math.max(1, Math.round(durationMs / 60_000));
  return `${mins} min`;
}

export function TournamentRoundsSection({
  tournamentId,
  rounds,
  isRegistered,
  tournamentStatus,
}: TournamentRoundsSectionProps): React.ReactElement | null {
  const router = useRouter();
  const toast = useToast();
  const { start, isPending } = useStartRoundAttempt();
  const [startingRoundId, setStartingRoundId] = useState<string | null>(null);

  if (rounds.length === 0) {
    return null;
  }

  const sortedRounds = [...rounds].sort(
    (a, b) => a.roundNumber - b.roundNumber,
  );

  const handlePlayRound = async (round: TournamentRoundResponseDto) => {
    setStartingRoundId(round.roundId);
    try {
      const result = await start(tournamentId, round.roundId);
      if (result?.attemptId) {
        toast.push({
          title: `Round ${round.roundNumber} started`,
          body: result.message || `Entering "${round.name}".`,
          durationMs: DEFAULT_TOAST_DURATION_MS,
        });
        router.push(`/quiz-history/${result.attemptId}`);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not start this round.";
      toast.push({
        title: "Unable to start round",
        body: message,
        durationMs: DEFAULT_TOAST_DURATION_MS,
      });
    } finally {
      setStartingRoundId(null);
    }
  };

  return (
    <section
      aria-label="Tournament rounds"
      className="space-y-4"
      data-testid="tournament-rounds-section"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-brand" aria-hidden="true" />
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Rounds
          </h2>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            ({sortedRounds.length})
          </span>
        </div>
      </div>

      <div className="grid gap-3">
        {sortedRounds.map((round) => {
          const status = String(round.status).toLowerCase();
          const badgeClass =
            ROUND_STATUS_BADGE[status] ??
            "bg-muted text-muted-foreground border-border";
          const windowLabel = formatRoundWindow(round.startAt, round.endAt);
          const durationLabel = formatDurationMinutes(round.durationMs);
          const canPlay =
            isRegistered &&
            tournamentStatus !== "cancelled" &&
            tournamentStatus !== "finished" &&
            (status === "active" ||
              status === "open" ||
              status === "ongoing" ||
              tournamentStatus === "ongoing");
          const isThisRoundStarting =
            isPending && startingRoundId === round.roundId;

          return (
            <div
              key={round.roundId}
              className="rounded-xl border border-border/70 bg-card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wide text-muted-foreground tabular-nums">
                    Round {round.roundNumber}
                  </span>
                  <h3 className="text-sm font-semibold text-foreground">
                    {round.name}
                  </h3>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${badgeClass}`}
                  >
                    {status}
                  </span>
                  {round.isElimination ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      Elimination
                    </span>
                  ) : null}
                </div>

                {round.description ? (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {round.description}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  {windowLabel ? (
                    <span className="font-mono tabular-nums">
                      {windowLabel}
                    </span>
                  ) : null}
                  {durationLabel ? (
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {durationLabel}
                    </span>
                  ) : null}
                </div>
              </div>

              {canPlay ? (
                <div className="shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handlePlayRound(round)}
                    disabled={isPending}
                    className="gap-1.5"
                    data-testid={`play-round-${round.roundId}`}
                  >
                    {isThisRoundStarting ? (
                      <>
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                        Starting…
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Play Round
                      </>
                    )}
                  </Button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
