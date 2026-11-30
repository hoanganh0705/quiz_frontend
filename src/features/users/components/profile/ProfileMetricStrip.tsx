"use client";

import { memo } from "react";

import { BookOpen, Flame, Gamepad2, Users } from "lucide-react";

import { Card } from "@/components/ui/Card";

export interface ProfileMetricStripProps {
  quizzesCreatedCount: number;
  quizzesPublishedCount: number;
  quizzesTakenCount: number;
  averageScore: number;
  currentStreak: number;
  highestStreak: number | null;
  followersCount: number;
  followingCount: number;
}

export const ProfileMetricStrip = memo(function ProfileMetricStrip({
  quizzesCreatedCount,
  quizzesPublishedCount,
  quizzesTakenCount,
  averageScore,
  currentStreak,
  highestStreak,
  followersCount,
  followingCount,
}: ProfileMetricStripProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      <Card className="p-4 bg-card border-border/80 hover:border-brand/40 transition-colors rounded-xl shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-muted-foreground">
            Quizzes Created
          </span>
          <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="text-2xl font-bold font-mono tabular-nums text-foreground mb-1">
          {quizzesCreatedCount.toLocaleString()}
        </div>
        <div className="text-xs text-muted-foreground font-mono tabular-nums">
          {quizzesPublishedCount.toLocaleString()} published
        </div>
      </Card>

      <Card className="p-4 bg-card border-border/80 hover:border-emerald-500/40 transition-colors rounded-xl shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-muted-foreground">
            Quizzes Taken
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Gamepad2 className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="text-2xl font-bold font-mono tabular-nums text-foreground mb-1">
          {quizzesTakenCount.toLocaleString()}
        </div>
        <div className="text-xs text-muted-foreground">
          Avg Score:{" "}
          <span className="font-mono tabular-nums font-medium">
            {averageScore.toFixed(0)}%
          </span>
        </div>
      </Card>

      <Card className="p-4 bg-card border-border/80 hover:border-amber-500/40 transition-colors rounded-xl shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-muted-foreground">
            Current Streak
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Flame className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="text-2xl font-bold font-mono tabular-nums text-foreground mb-1">
          {currentStreak.toLocaleString()}{" "}
          <span className="text-xs font-sans font-normal text-muted-foreground">
            days
          </span>
        </div>
        <div className="text-xs text-muted-foreground">
          Best:{" "}
          <span className="font-mono tabular-nums font-medium">
            {(highestStreak ?? currentStreak).toLocaleString()} days
          </span>
        </div>
      </Card>

      <Card className="p-4 bg-card border-border/80 hover:border-indigo-500/40 transition-colors rounded-xl shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-muted-foreground">
            Followers
          </span>
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
            <Users className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="text-2xl font-bold font-mono tabular-nums text-foreground mb-1">
          {followersCount.toLocaleString()}
        </div>
        <div className="text-xs text-muted-foreground">
          Following:{" "}
          <span className="font-mono tabular-nums font-medium">
            {followingCount.toLocaleString()}
          </span>
        </div>
      </Card>
    </div>
  );
});
