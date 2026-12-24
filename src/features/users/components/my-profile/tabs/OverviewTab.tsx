import Link from "next/link";
import { memo } from "react";

import { ArrowRight, Compass, Flame, Sparkles } from "lucide-react";

import { Card, CardContent } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";

export interface OverviewTabProps {
  level?: number;
  currentLevelXP?: number;
  nextLevelXP?: number;
  levelProgress?: number;
}

function formatXP(xp: number): string {
  return xp.toLocaleString();
}

export const OverviewTab = memo(function OverviewTab({
  level = 1,
  currentLevelXP = 0,
  nextLevelXP = 100,
  levelProgress = 0,
}: OverviewTabProps) {
  const xpToNextLevel = Math.max(0, nextLevelXP - currentLevelXP);
  const clampedPercent = Math.min(100, Math.max(0, levelProgress));

  return (
    <div className="space-y-6 mt-6">
      {/* Level Progress Hero Card */}
      <Card className="bg-editorial-grid py-0 overflow-hidden">
        <CardContent className="p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
                <span className="font-mono text-[10px] font-bold uppercase leading-none">
                  LVL
                </span>
                <span className="font-display text-2xl font-extrabold leading-none">
                  {level}
                </span>
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Level Progress
                </h2>
                <p className="text-sm text-muted-foreground">
                  {formatXP(xpToNextLevel)} XP needed to reach Level {level + 1}
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border-2 border-border bg-card px-4 py-1.5 font-mono text-sm font-extrabold tabular-nums text-foreground brutal-shadow-xs">
              <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>
                {formatXP(currentLevelXP)} / {formatXP(nextLevelXP)} XP
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Progress
              value={clampedPercent}
              className="h-5 rounded-full border-2 border-border bg-card"
              aria-label={`Level progress: ${clampedPercent.toFixed(1)}%`}
            />
            <div className="flex items-center justify-between text-xs font-mono font-bold text-muted-foreground tabular-nums">
              <span>Level {level}</span>
              <span className="text-foreground">
                {clampedPercent.toFixed(0)}% complete
              </span>
              <span>Level {level + 1}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ways to Earn XP — balanced 2-column action cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Link
          href="/daily-challenge"
          className="group flex flex-col justify-between gap-4 rounded-2xl border-2 border-border bg-brutal-yellow-soft p-5 brutal-shadow-sm brutal-press hover:bg-brutal-yellow"
        >
          <div className="flex items-center justify-between">
            <div className="flex size-11 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="inline-flex size-9 items-center justify-center rounded-full border-2 border-border bg-card text-foreground transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-lg font-extrabold text-foreground">
              Today&apos;s Daily Challenge
            </h3>
            <p className="text-sm text-foreground-secondary">
              Complete today&apos;s challenge to earn bonus XP and keep your
              streak alive.
            </p>
          </div>
        </Link>

        <Link
          href="/quizzes"
          className="group flex flex-col justify-between gap-4 rounded-2xl border-2 border-border bg-accent p-5 brutal-shadow-sm brutal-press hover:bg-brutal-cyan-soft"
        >
          <div className="flex items-center justify-between">
            <div className="flex size-11 items-center justify-center rounded-xl border-2 border-border bg-card text-brand brutal-shadow-xs">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="inline-flex size-9 items-center justify-center rounded-full border-2 border-border bg-card text-foreground transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-lg font-extrabold text-foreground">
              Explore Quiz Arenas
            </h3>
            <p className="text-sm text-foreground-secondary">
              Pick a category, beat high scores, and climb toward Level{" "}
              {level + 1}.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
});
