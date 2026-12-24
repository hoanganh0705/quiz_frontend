"use client";

import Link from "next/link";

import {
  ArrowLeft,
  Award,
  Crown,
  Gamepad2,
  Medal,
  TrendingUp,
  Trophy,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

import { cn } from "@/shared/utils/merge-class-names";

import type {
  FinalLeaderboardDto,
  LeaderboardEntryDto,
  PlayerProgressDto,
} from "@/features/instances/play/types";

interface GameResultSummaryProps {
  finalLeaderboard: FinalLeaderboardDto | null;
  playerProgress: PlayerProgressDto | null;
  currentPlayerId: string | null;
  instanceId?: string;
  closureReason?: string;
  className?: string;
}

function RankMedal({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground">
        <Trophy className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
      </div>
    );
  }
  if (rank === 2) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-border bg-brutal-cyan text-sidebar-accent-foreground">
        <Medal className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
      </div>
    );
  }
  if (rank === 3) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-border bg-amber-300 text-sidebar-accent-foreground">
        <Medal className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-border bg-muted text-foreground text-sm font-extrabold font-mono">
      #{rank}
    </div>
  );
}

interface PlayerResultRowProps {
  entry: LeaderboardEntryDto;
  isCurrentPlayer: boolean;
  rank: number;
}

function formatCompletionTime(
  timeTakenMs: number | null | undefined,
): string | null {
  if (
    typeof timeTakenMs !== "number" ||
    !Number.isFinite(timeTakenMs) ||
    timeTakenMs <= 0
  ) {
    return null;
  }
  const totalSeconds = Math.max(1, Math.round(timeTakenMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function PlayerResultRow({
  entry,
  isCurrentPlayer,
  rank,
}: PlayerResultRowProps) {
  const initial = (entry.displayName || entry.playerId).charAt(0).toUpperCase();
  const formattedTime = formatCompletionTime(entry.timeTakenMs);
  const hasCorrectCount = typeof entry.correctCount === "number";

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl transition-colors border-2 border-border brutal-shadow-xs",
        isCurrentPlayer
          ? "bg-brutal-yellow-soft"
          : "bg-card hover:bg-accent/35",
      )}
      data-testid="result-row"
      data-current-player={isCurrentPlayer}
    >
      <RankMedal rank={rank} />

      <Avatar className="h-10 w-10 shrink-0 border-2 border-border">
        <AvatarImage src={entry.avatarUrl} alt={entry.displayName} />
        <AvatarFallback className="font-extrabold text-xs bg-muted text-foreground">
          {initial}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-extrabold truncate text-foreground">
            {entry.displayName || "Player"}
          </p>
          {isCurrentPlayer && (
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground">
              You
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 font-mono tabular-nums">
          {hasCorrectCount
            ? `${entry.correctCount} correct · ${entry.answeredCount} answered`
            : `${entry.answeredCount} answered`}
          {formattedTime ? ` · ${formattedTime}` : ""}
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-foreground">
          {Math.round(entry.score).toLocaleString()}
        </p>
        <p className="text-xs font-mono font-bold uppercase text-muted-foreground">
          pts
        </p>
      </div>
    </div>
  );
}

function ResultMessage({
  rank,
  total,
}: {
  rank: number | null;
  total: number;
}) {
  if (rank === null) {
    return (
      <p className="text-sm font-medium text-foreground-secondary text-center">
        Thanks for playing! Here are the final match results.
      </p>
    );
  }
  if (rank === 1) {
    return (
      <div className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-border bg-brutal-yellow px-4 py-1 text-sm font-extrabold text-sidebar-accent-foreground brutal-shadow-xs">
        <Crown className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        <span>Champion! You finished in 1st place!</span>
      </div>
    );
  }
  if (rank === 2) {
    return (
      <div className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-border bg-card px-4 py-1 text-sm font-extrabold text-foreground brutal-shadow-xs">
        <Award className="w-4 h-4 text-brand stroke-[2.5]" aria-hidden="true" />
        <span>Runner-up! Outstanding 2nd place performance!</span>
      </div>
    );
  }
  if (rank === 3) {
    return (
      <div className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-border bg-brutal-yellow-soft px-4 py-1 text-sm font-extrabold text-foreground brutal-shadow-xs">
        <Award className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        <span>Podium finish! You took 3rd place!</span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-border bg-card px-4 py-1 text-sm font-bold text-foreground brutal-shadow-xs">
      <TrendingUp className="h-4 w-4 text-brand" aria-hidden="true" />
      <span>
        You placed #{rank} of {total} players. Well played!
      </span>
    </div>
  );
}

interface PodiumProps {
  entries: LeaderboardEntryDto[];
  currentPlayerId: string | null;
}

function BattlePodium({ entries, currentPlayerId }: PodiumProps) {
  if (entries.length === 0) return null;

  const first = entries[0];
  const second = entries[1];
  const third = entries[2];

  return (
    <div className="flex items-end justify-center gap-3 sm:gap-5 pt-6 pb-2">
      {/* 2nd Place */}
      {second ? (
        <div
          className={cn(
            "flex-1 max-w-[140px] sm:max-w-[175px] flex flex-col items-center p-3.5 sm:p-4 rounded-2xl border-2 border-border bg-accent brutal-shadow-sm",
          )}
        >
          <div className="relative mb-3">
            <Avatar className="w-14 h-14 sm:w-16 sm:h-16 border-2 border-border bg-card">
              <AvatarImage src={second.avatarUrl} alt={second.displayName} />
              <AvatarFallback className="font-extrabold text-sm bg-card text-foreground">
                {second.displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border-2 border-border bg-card px-2.5 py-0.5 font-mono text-xs font-extrabold text-foreground">
              #2
            </div>
          </div>
          <h3 className="font-display text-foreground font-extrabold text-sm sm:text-base text-center truncate w-full mt-1">
            {second.displayName}
            {second.playerId === currentPlayerId && " (You)"}
          </h3>
          <p className="text-foreground-secondary text-xs font-mono font-bold tabular-nums mt-0.5">
            {Math.round(second.score).toLocaleString()} pts
          </p>
        </div>
      ) : null}

      {/* 1st Place */}
      {first ? (
        <div
          className={cn(
            "flex-1 max-w-[155px] sm:max-w-[195px] flex flex-col items-center p-4 sm:p-5 rounded-2xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-md -mt-4 sm:-mt-6 relative",
          )}
        >
          <Crown
            className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.5] mb-2"
            aria-hidden="true"
          />
          <div className="relative mb-3">
            <Avatar className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-border bg-card">
              <AvatarImage src={first.avatarUrl} alt={first.displayName} />
              <AvatarFallback className="font-extrabold text-base bg-card text-foreground">
                {first.displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border-2 border-border bg-primary px-3 py-0.5 font-mono text-xs font-extrabold text-primary-foreground">
              #1
            </div>
          </div>
          <h3 className="font-display font-extrabold text-base sm:text-lg text-center truncate w-full mt-1">
            {first.displayName}
            {first.playerId === currentPlayerId && " (You)"}
          </h3>
          <p className="text-xs sm:text-sm font-mono font-extrabold tabular-nums mt-0.5">
            {Math.round(first.score).toLocaleString()} pts
          </p>
        </div>
      ) : null}

      {/* 3rd Place */}
      {third ? (
        <div
          className={cn(
            "flex-1 max-w-[140px] sm:max-w-[175px] flex flex-col items-center p-3.5 sm:p-4 rounded-2xl border-2 border-border bg-brutal-yellow-soft brutal-shadow-sm mt-2 sm:mt-4",
          )}
        >
          <div className="relative mb-3">
            <Avatar className="w-14 h-14 sm:w-16 sm:h-16 border-2 border-border bg-card">
              <AvatarImage src={third.avatarUrl} alt={third.displayName} />
              <AvatarFallback className="font-extrabold text-sm bg-card text-foreground">
                {third.displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border-2 border-border bg-card px-2.5 py-0.5 font-mono text-xs font-extrabold text-foreground">
              #3
            </div>
          </div>
          <h3 className="font-display text-foreground font-extrabold text-sm sm:text-base text-center truncate w-full mt-1">
            {third.displayName}
            {third.playerId === currentPlayerId && " (You)"}
          </h3>
          <p className="text-foreground-secondary text-xs font-mono font-bold tabular-nums mt-0.5">
            {Math.round(third.score).toLocaleString()} pts
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function GameResultSummary({
  finalLeaderboard,
  playerProgress,
  currentPlayerId,
  instanceId,
  closureReason,
  className,
}: GameResultSummaryProps) {
  if (!finalLeaderboard) {
    return (
      <div
        className={cn("space-y-4 max-w-3xl mx-auto", className)}
        data-testid="game-result-summary-loading"
      >
        <div className="flex items-center gap-4 p-5 rounded-2xl border-2 border-border bg-card">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-4 rounded-2xl border-2 border-border/40 bg-card"
            >
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-4 flex-1 max-w-40" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const { entries, totalQuestions } = finalLeaderboard;

  const matchedEntry = entries.find((e) => e.playerId === currentPlayerId);
  const playerRank =
    matchedEntry?.rank ??
    playerProgress?.rank ??
    (entries.findIndex((e) => e.playerId === currentPlayerId) !== -1
      ? entries.findIndex((e) => e.playerId === currentPlayerId) + 1
      : null);
  const playerScore = Math.round(
    matchedEntry?.score ?? playerProgress?.currentScore ?? 0,
  );
  const hasServerCorrectCount = typeof matchedEntry?.correctCount === "number";
  const playerAnswered =
    matchedEntry?.answeredCount ??
    playerProgress?.answeredCount ??
    totalQuestions;
  const playerCorrectOrAnswered = hasServerCorrectCount
    ? matchedEntry!.correctCount!
    : playerAnswered;
  const totalQuestionsCount =
    totalQuestions > 0
      ? totalQuestions
      : (playerProgress?.totalQuestions ?? playerAnswered);

  return (
    <Card
      className={cn(
        "bg-card border-[3px] border-border rounded-3xl py-0 gap-0 brutal-shadow-lg overflow-hidden max-w-3xl mx-auto",
        className,
      )}
      data-testid="game-result-summary"
      aria-label="Game results"
    >
      {/* Celebration Hero Header Band */}
      <div className="bg-accent/70 bg-editorial-grid border-b-2 border-border px-5 py-7 sm:px-8 sm:py-8 text-center space-y-3.5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-sm">
          <Trophy className="h-8 w-8 stroke-[2.4]" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          {closureReason === "timeout" ? (
            <span
              className="inline-flex items-center rounded-full border-2 border-border bg-card px-3 py-0.5 text-xs font-extrabold text-foreground"
              data-testid="result-timeout-badge"
            >
              Time&apos;s Up
            </span>
          ) : null}
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Battle Complete!
          </h1>
          <div>
            <ResultMessage rank={playerRank} total={entries.length} />
          </div>
        </div>
      </div>

      <CardContent className="p-5 sm:p-8 space-y-7">
        {/* Player Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-brutal-yellow text-sidebar-accent-foreground border-2 border-border p-3.5 rounded-2xl text-center brutal-shadow-xs">
            <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums">
              {playerRank !== null ? `#${playerRank}` : "—"}
            </p>
            <p className="text-xs font-bold mt-0.5">Your Rank</p>
          </div>
          <div className="bg-card border-2 border-border p-3.5 rounded-2xl text-center brutal-shadow-xs">
            <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-foreground">
              {playerScore.toLocaleString()}
            </p>
            <p className="text-xs font-bold text-muted-foreground mt-0.5">
              Your Score
            </p>
          </div>
          <div className="bg-card border-2 border-border p-3.5 rounded-2xl text-center brutal-shadow-xs">
            <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-foreground">
              {playerCorrectOrAnswered}/{totalQuestionsCount}
            </p>
            <p className="text-xs font-bold text-muted-foreground mt-0.5">
              {hasServerCorrectCount ? "Correct" : "Answered"}
            </p>
          </div>
          <div className="bg-card border-2 border-border p-3.5 rounded-2xl text-center brutal-shadow-xs">
            <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-foreground">
              {entries.length}
            </p>
            <p className="text-xs font-bold text-muted-foreground mt-0.5">
              Players
            </p>
          </div>
        </div>

        {/* Top 3 Visual Podium */}
        {entries.length >= 2 && (
          <BattlePodium entries={entries} currentPlayerId={currentPlayerId} />
        )}

        {/* Final Standings List */}
        {entries.length > 0 && (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display text-lg font-extrabold text-foreground">
                Final Standings
              </h2>
              <span className="rounded-full border-2 border-border bg-accent px-2.5 py-0.5 font-mono text-xs font-bold text-foreground">
                {entries.length} {entries.length === 1 ? "player" : "players"}
              </span>
            </div>
            <div className="space-y-2.5">
              {entries.map((entry, idx) => (
                <PlayerResultRow
                  key={entry.playerId}
                  entry={entry}
                  isCurrentPlayer={entry.playerId === currentPlayerId}
                  rank={idx + 1}
                />
              ))}
            </div>
          </div>
        )}

        {/* Navigation Action Buttons */}
        <div className="pt-5 border-t-2 border-border/15 flex flex-col sm:flex-row items-center justify-center gap-3">
          {instanceId && (
            <Button
              variant="default"
              asChild
              className="w-full sm:w-auto rounded-full px-6 gap-2"
              data-testid="return-to-instance"
            >
              <Link href={`/instances/${instanceId}`}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Return to Lobby
              </Link>
            </Button>
          )}
          <Button
            variant="secondary"
            asChild
            className="w-full sm:w-auto rounded-full px-6 gap-2"
          >
            <Link href="/instances">
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              Explore Battles
            </Link>
          </Button>
          <Button
            variant="outline"
            asChild
            className="w-full sm:w-auto rounded-full px-6 gap-2 hover:bg-accent"
          >
            <Link href="/leaderboard">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              Leaderboard
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
