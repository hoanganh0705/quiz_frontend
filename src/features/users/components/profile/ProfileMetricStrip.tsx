"use client";

import { memo } from "react";

import { BookOpen, Flame, Gamepad2, Users } from "lucide-react";

import { MetricCard } from "@/components/ui/MetricCard";

export interface ProfileMetricStripProps {
  quizzesCreatedCount: number;
  quizzesPublishedCount: number;
  quizzesTakenCount: number;
  averageScore: number;
  currentStreak: number;
  highestStreak: number | null;
  friendsCount: number;
}

export const ProfileMetricStrip = memo(function ProfileMetricStrip({
  quizzesCreatedCount,
  quizzesPublishedCount,
  quizzesTakenCount,
  averageScore,
  currentStreak,
  highestStreak,
  friendsCount,
}: ProfileMetricStripProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      <MetricCard
        label="Quizzes Created"
        icon={BookOpen}
        tone="accent"
        value={quizzesCreatedCount.toLocaleString()}
        sublabel={`${quizzesPublishedCount.toLocaleString()} published`}
      />
      <MetricCard
        label="Quizzes Taken"
        icon={Gamepad2}
        tone="default"
        value={quizzesTakenCount.toLocaleString()}
        sublabel={
          <>
            Avg Score:{" "}
            <span className="font-bold text-foreground">
              {averageScore.toFixed(0)}%
            </span>
          </>
        }
      />
      <MetricCard
        label="Current Streak"
        icon={Flame}
        tone="yellow"
        value={
          <>
            {currentStreak.toLocaleString()}{" "}
            <span className="text-xs font-sans font-semibold text-muted-foreground">
              days
            </span>
          </>
        }
        sublabel={
          <>
            Best:{" "}
            <span className="font-bold text-foreground">
              {(highestStreak ?? currentStreak).toLocaleString()} days
            </span>
          </>
        }
      />
      <MetricCard
        label="Friends"
        icon={Users}
        tone="amber"
        value={friendsCount.toLocaleString()}
        sublabel="Mutual connections"
      />
    </div>
  );
});
