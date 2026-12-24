"use client";

/**
 * `DailyChallengeCard` — the day's featured challenge card.
 *
 * Renders the day's quiz title, date, question count, difficulty pill, and the
 * reward XP. The card is the live surface — it is rendered when the
 * wrapper reports `kind: 'ok'`. The placeholder surface
 * (`<DailyChallengePlaceholder />`) is rendered when the wrapper
 * reports `kind: 'missing-endpoint'`; the skeleton is rendered
 * during the initial loading phase. The live composition
 * switches between them.
 *
 * ## Status-aware CTAs
 *
 *   - `status === 'pending'` + unauthenticated → "Sign in to play"
 *     link to `/login?redirect=/daily-challenge`.
 *   - `status === 'pending'` + authenticated → inline "Start today's
 *     challenge" affordance (the play surface below toggles to active;
 *     no navigation needed).
 *   - `status === 'completed'` → recap line: "You scored X% — Rank #Y
 *     — see you tomorrow."
 *   - `status === 'expired'` → expired copy line, no CTA.
 *
 * ## CLS-zero invariant
 *
 * The card's outer dimensions (`min-h-40`, fixed `padding`, and
 * fixed `gap`) match the skeleton's dimensions exactly. A future
 * change that alters one without the other will fail the
 * `DailyChallengeSkeleton.matchesCardDimensions` test.
 *
 * ## Accessibility
 *
 * The card is a non-interactive display by default; the CTA links
 * are keyboard-reachable. The `role="region"` and the
 * `aria-labelledby` give screen readers a navigable landmark.
 */

import Link from "next/link";

import { Calendar, CheckCircle2, Clock, LogIn, Sparkles, Trophy } from "lucide-react";

import { LOGIN_ROUTE } from "@/shared/config/routes";
import { cn } from "@/shared/utils/merge-class-names";

import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

import type { DailyChallengeView } from "../types/dto";

export interface DailyChallengeCardProps {
  challenge: DailyChallengeView;
  /** Whether the viewer is authenticated (drives the CTA branch). */
  isAuthenticated?: boolean;
  /** Whether to render the reward XP chip in the card header (disable when an outer pulse strip already displays Top Prize). */
  showReward?: boolean;
  className?: string;
}

const DIFFICULTY_LABEL: Record<DailyChallengeView["difficulty"], string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const DIFFICULTY_VARIANT: Record<
  DailyChallengeView["difficulty"],
  "difficulty-easy" | "difficulty-medium" | "difficulty-hard"
> = {
  easy: "difficulty-easy",
  medium: "difficulty-medium",
  hard: "difficulty-hard",
};

function StatusCta({
  challenge,
  isAuthenticated,
}: {
  challenge: DailyChallengeView;
  isAuthenticated: boolean;
}) {
  if (challenge.status === "completed") {
    const score = Math.round(challenge.scorePercent ?? 0);
    const hasRank = challenge.rank !== null && challenge.rank > 0;
    const perCorrectXp = challenge.perCorrectXp ?? 20;
    const correctCount = Math.round(
      ((challenge.scorePercent ?? 0) / 100) * challenge.totalQuestions,
    );
    const totalXpEarned =
      challenge.xpEarned ??
      (challenge.rewardXp ?? 0) + correctCount * perCorrectXp;

    return (
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border bg-emerald-500/12 px-4 py-3.5"
        data-testid="daily-challenge-card-completed"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-emerald-500 text-white brutal-shadow-xs">
            <CheckCircle2 className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-foreground">
            You scored{" "}
            <span className="font-mono font-extrabold tabular-nums">
              {score}%
            </span>
            {hasRank ? (
              <>
                {" "}— Rank{" "}
                <span className="font-mono font-extrabold tabular-nums">
                  #{challenge.rank!.toLocaleString()}
                </span>
              </>
            ) : null}
            {" "}— see you tomorrow.
          </p>
        </div>

        {totalXpEarned > 0 ? (
          <span
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-brutal-yellow px-3 py-1 font-mono text-xs font-extrabold tabular-nums text-sidebar-accent-foreground brutal-shadow-xs shrink-0"
            data-testid="daily-challenge-card-xp-earned"
          >
            <Sparkles className="h-3.5 w-3.5 stroke-[2.25]" aria-hidden="true" />
            +{totalXpEarned.toLocaleString()} XP earned
          </span>
        ) : null}
      </div>
    );
  }

  if (challenge.status === "expired") {
    return (
      <p
        className="text-sm text-foreground-secondary"
        data-testid="daily-challenge-card-expired"
      >
        Today&apos;s window has closed. The next challenge goes live at
        midnight.
      </p>
    );
  }

  // status === 'pending'
  if (!isAuthenticated) {
    return (
      <Link
        href={`${LOGIN_ROUTE}?redirect=/daily-challenge`}
        data-testid="daily-challenge-card-signin"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
      >
        <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Sign in to play</span>
      </Link>
    );
  }

  return (
    <p
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand"
      data-testid="daily-challenge-card-cta"
    >
      <span>Start today&apos;s challenge below.</span>
    </p>
  );
}

function formatChallengeDate(dateString: string): string {
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function DailyChallengeCard({
  challenge,
  isAuthenticated = false,
  showReward = true,
  className,
}: DailyChallengeCardProps) {
  return (
    <Card
      role="region"
      aria-labelledby="daily-challenge-card-title"
      data-testid="daily-challenge-card"
      data-status={challenge.status}
      className={cn(
        "min-h-40 rounded-2xl border-2 border-border bg-card text-foreground brutal-shadow-sm py-6",
        className,
      )}
    >
      <CardHeader>
        <div className="flex flex-wrap justify-between items-start gap-2">
          <div>
            <CardTitle
              id="daily-challenge-card-title"
              className="text-xl font-bold"
            >
              {challenge.quizTitle || `${challenge.category} Challenge`}
            </CardTitle>
            <p className="mt-1 text-foreground-secondary text-sm">
              Earn +{challenge.rewardXp} XP on completion plus +
              {challenge.perCorrectXp ?? 20} XP for every right answer.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-sm">
            {challenge.status === "completed" ? (
              <span
                className="inline-flex items-center gap-1 rounded-full border-2 border-border bg-emerald-500/20 px-3 py-0.5 text-xs font-extrabold text-emerald-800 dark:text-emerald-300"
                data-testid="daily-challenge-card-completed-badge"
              >
                <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                Completed
              </span>
            ) : null}
            <Badge
              variant={DIFFICULTY_VARIANT[challenge.difficulty]}
              data-testid="daily-challenge-card-difficulty"
              data-difficulty={challenge.difficulty}
              aria-label={`Difficulty: ${DIFFICULTY_LABEL[challenge.difficulty]}`}
            >
              {DIFFICULTY_LABEL[challenge.difficulty]}
            </Badge>
            {showReward ? (
              <div
                className="inline-flex items-center space-x-1 text-muted-foreground text-sm font-mono tabular-nums"
                aria-label={`Reward: ${challenge.rewardXp} XP`}
              >
                <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
                <span className="font-semibold text-foreground">+{challenge.rewardXp} XP</span>
              </div>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-xs text-foreground-secondary">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <time dateTime={challenge.date}>
              {formatChallengeDate(challenge.date)}
            </time>
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{challenge.totalQuestions} questions</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Daily challenge</span>
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <StatusCta challenge={challenge} isAuthenticated={isAuthenticated} />
      </CardContent>
    </Card>
  );
}
