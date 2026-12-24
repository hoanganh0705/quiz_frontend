"use client";

import Link from "next/link";

import { ArrowRight, Flame, Swords, Trophy, Zap } from "lucide-react";

import { useLeaderboard } from "@/features/leaderboard/hooks/useLeaderboard";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

import type { LeaderboardEntryDto } from "@/lib/api/generated/schemas";

export interface HomeArenaSplitProps {
  topPlayers?: readonly LeaderboardEntryDto[];
}

function getRankMedalClass(rank: number): string {
  if (rank === 1) {
    return "bg-brutal-yellow text-sidebar-accent-foreground";
  }
  if (rank === 2) {
    return "bg-accent text-foreground";
  }
  if (rank === 3) {
    return "bg-brutal-yellow-soft text-foreground";
  }
  return "bg-muted text-foreground";
}

export function HomeArenaSplit({
  topPlayers = [],
}: HomeArenaSplitProps): React.ReactElement {
  // Query the same default period ("weekly") as /leaderboard so ranks and XP match 1-to-1.
  const { entries: liveEntries } = useLeaderboard("weekly");
  const leaders = (liveEntries.length > 0 ? liveEntries : topPlayers).slice(
    0,
    5,
  );

  return (
    <section
      aria-label="Competitive arena"
      className="grid gap-6 lg:grid-cols-12"
      data-testid="home-arena-split"
    >
      {/* Left: Top Champions Leaderboard Card */}
      <div className="flex flex-col overflow-hidden rounded-2xl border-2 border-border bg-card brutal-shadow-md lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-border bg-accent/55 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground">
              <Trophy className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Top Champions
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                This week&apos;s XP leaders across the arena
              </p>
            </div>
          </div>

          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href="/leaderboard">
              <span>Full Leaderboard</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="flex-1 p-4 sm:p-5">
          {leaders.length === 0 ? (
            <div className="flex h-full min-h-48 flex-col items-center justify-center gap-2 text-center">
              <p className="font-display text-base font-extrabold text-foreground">
                No champions ranked yet
              </p>
              <p className="text-sm text-muted-foreground">
                Finish a quiz to claim the #1 spot on the leaderboard.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5 list-none">
              {leaders.map((entry, idx) => {
                const rank = Number(entry.rank) || idx + 1;
                const xp = Number(entry.xp) || 0;
                const initials =
                  entry.displayName
                    .split(" ")
                    .filter(Boolean)
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase() || "U";

                return (
                  <li key={entry.userId}>
                    <Link
                      href={`/profile/${entry.userId}`}
                      className={cn(
                        "group flex items-center justify-between gap-3 rounded-xl border-2 border-border px-3.5 py-2.5 transition-colors",
                        rank === 1
                          ? "bg-brutal-yellow-soft hover:bg-brutal-yellow/75"
                          : "bg-background hover:bg-accent/45",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-border font-mono text-xs font-extrabold tabular-nums",
                            getRankMedalClass(rank),
                          )}
                        >
                          #{rank}
                        </span>
                        <Avatar className="size-9 shrink-0 border-2 border-border bg-card">
                          {entry.avatarUrl ? (
                            <AvatarImage
                              src={entry.avatarUrl}
                              alt={entry.displayName}
                            />
                          ) : null}
                          <AvatarFallback className="bg-accent text-xs font-extrabold text-foreground">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <span className="truncate font-display text-base font-extrabold text-foreground transition-colors group-hover:text-brand">
                          {entry.displayName}
                        </span>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-border bg-card px-3 py-1 font-mono text-xs font-extrabold tabular-nums text-foreground">
                        <Zap
                          className="h-3 w-3 text-brand fill-brand"
                          aria-hidden="true"
                        />
                        {xp.toLocaleString()} XP
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Right: Stacked Mode Action Cards (Daily Challenge + Live Battles) */}
      <div className="flex flex-col gap-5 lg:col-span-5">
        <div className="flex flex-1 flex-col justify-between gap-4 rounded-2xl border-2 border-border bg-brutal-yellow bg-editorial-grid p-6 text-sidebar-accent-foreground brutal-shadow-md">
          <div className="space-y-2">
            <span className="inline-flex size-10 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground">
              <Flame className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
            </span>
            <h3 className="font-display text-2xl font-extrabold tracking-tight">
              Daily Challenge
            </h3>
            <p className="text-sm font-medium leading-relaxed text-sidebar-accent-foreground/85">
              One curated set every day. Earn bonus XP, unlock streak freezes,
              and keep your momentum alive.
            </p>
          </div>
          <div>
            <Button
              asChild
              variant="outline"
              className="rounded-full bg-card px-5 text-foreground"
            >
              <Link href="/daily-challenge">
                <span>Play Today&apos;s Challenge</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4 rounded-2xl border-2 border-border bg-accent bg-editorial-grid p-6 text-foreground brutal-shadow-md">
          <div className="space-y-2">
            <span className="inline-flex size-10 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground">
              <Swords className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
            </span>
            <h3 className="font-display text-2xl font-extrabold tracking-tight">
              Live Battles
            </h3>
            <p className="text-sm font-medium leading-relaxed text-muted-foreground">
              Host a live multiplayer lobby, share a room code, and race friends
              question-by-question in real time.
            </p>
          </div>
          <div>
            <Button asChild className="rounded-full px-5">
              <Link href="/instances">
                <span>Enter Live Arena</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
