"use client";

/**
 * `InfoCard` — the four up-top status cards for the live daily-challenge.
 *
 * Rendered only inside the live branch of `DailyChallengePage` (so it does
 * not run in placeholder, skeleton, error, or empty branches). Its data is
 * passed in as props from the page so the today/streak hooks are not
 * subscribed twice on the page route.
 *
 * The countdown ticks once per second under default motion preferences and
 * once per minute when `prefers-reduced-motion: reduce` is set, and the
 * `aria-live` announcement is suppressed under reduced motion.
 */

import * as React from "react";

import { Calendar, Clock, Flame, Trophy } from "lucide-react";

import { MetricCard } from "@/components/ui/MetricCard";

import { usePrefersReducedMotion } from "@/shared/hooks/use-prefers-reduced-motion";
import { cn } from "@/shared/utils/merge-class-names";

export interface InfoCardProps {
  /** When `null`, the page is loading the day's challenge and the reward copy is suppressed. */
  rewardXp: number | null;
  /** Additional XP awarded per correctly answered question. */
  perCorrectXp?: number | null;
  /** When `null`, the page is loading the day's challenge and the theme copy is suppressed. */
  category: string | null;
  /** Streak count. `null` means the viewer is not authenticated. */
  streak: number | null;
  isAuthenticated: boolean;
  /** Optional ISO timestamp when today's challenge expires. */
  expiresAt?: string | null;
  className?: string;
}

const TICK_INTERVAL_MS = 1_000;
const TICK_INTERVAL_REDUCED_MS = 60_000;

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

function formatRemaining(now: Date, expiresAt?: string | null): string {
  const parsed = expiresAt ? Date.parse(expiresAt) : Number.NaN;
  const targetMs = Number.isFinite(parsed)
    ? parsed
    : new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999,
      ).getTime();
  const diff = Math.max(targetMs - now.getTime(), 0);
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1_000);
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

const InfoCard = React.memo(function InfoCard({
  rewardXp,
  perCorrectXp = 20,
  category,
  streak,
  isAuthenticated,
  expiresAt,
  className,
}: InfoCardProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [timeRemaining, setTimeRemaining] = React.useState<string>("--:--:--");

  React.useEffect(() => {
    const update = () => {
      setTimeRemaining(formatRemaining(new Date(), expiresAt));
    };
    update();
    const interval = window.setInterval(
      update,
      prefersReducedMotion ? TICK_INTERVAL_REDUCED_MS : TICK_INTERVAL_MS,
    );
    return () => window.clearInterval(interval);
  }, [prefersReducedMotion, expiresAt]);

  const prizeLabel = rewardXp === null ? "—" : `+${rewardXp} XP`;
  const themeLabel = category ?? "—";
  const streakLabel =
    !isAuthenticated || streak === null
      ? "Login to track"
      : `${streak} ${streak === 1 ? "Day" : "Days"}`;
  const timeAriaLive = prefersReducedMotion ? "off" : "polite";

  return (
    <section
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
        className,
      )}
      aria-label="Challenge information"
    >
      <MetricCard
        label="Time Remaining"
        icon={Clock}
        tone="default"
        value={<span aria-live={timeAriaLive}>{timeRemaining}</span>}
      />
      <MetricCard
        label="Today's Theme"
        icon={Calendar}
        tone="accent"
        value={<span className="font-display text-lg">{themeLabel}</span>}
      />
      <MetricCard
        label="Completion Bonus"
        icon={Trophy}
        tone="yellow"
        value={prizeLabel}
        sublabel={
          rewardXp !== null && perCorrectXp && perCorrectXp > 0 ? (
            <span className="font-bold text-brand">
              +{perCorrectXp} XP / right
            </span>
          ) : undefined
        }
      />
      <MetricCard
        label="Your Streak"
        icon={Flame}
        tone="amber"
        value={streakLabel}
      />
    </section>
  );
});

export default InfoCard;
