"use client";

import Link from "next/link";

import { Clock } from "lucide-react";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { useRecentlyPlayedQuizzes } from "@/features/users/hooks/useRecentlyPlayedQuizzes";

import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

import { DifficultyBadge } from "@/shared/ui/DifficultyBadge";
import { formatShortDate } from "@/shared/utils/date-utils";

export default function RecentlyPlayedSection() {
  const { isAuthenticated } = useAuthState();
  const { items, isLoading } = useRecentlyPlayedQuizzes();

  if (!isAuthenticated) return null;

  if (isLoading && items.length === 0) {
    return (
      <section
        className="w-full"
        aria-label="Recently played quizzes"
        aria-busy="true"
      >
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">
          Recently Played
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 rounded-lg border border-border bg-muted/30 animate-pulse"
              aria-hidden="true"
            />
          ))}
        </div>
      </section>
    );
  }

  // Show an empty state instead of returning null so the page rhythm stays
  // stable for signed-in users who haven't played anything yet.
  if (items.length === 0) {
    return (
      <section
        className="w-full"
        aria-label="Recently played quizzes"
        data-testid="recently-played-empty"
      >
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">
          Recently Played
        </h2>
        <div className="rounded-xl border border-border/70 bg-card/60 p-6 text-center shadow-2xs">
          <p className="text-sm text-muted-foreground">
            Play a quiz and it will appear here so you can jump back in.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full" aria-label="Recently played quizzes">
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">
        Recently Played
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <Card key={item.quizId}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <DifficultyBadge difficulty={item.difficulty} />
                <span className="text-xs text-muted-foreground font-mono tabular-nums flex items-center gap-1">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {formatShortDate(item.playedAt)}
                </span>
              </div>
              <p className="font-semibold line-clamp-2">{item.quizTitle}</p>
              <p className="text-xs text-muted-foreground font-mono tabular-nums">
                Score: {item.scorePercent}%
              </p>
              <Button
                asChild
                size="sm"
                className="w-full bg-brand hover:bg-brand-hover text-brand-foreground font-semibold"
              >
                <Link href={`/quizzes/${item.slug || item.quizId}/start`}>
                  Play Again
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
