"use client";

import { Compass, Trophy } from "lucide-react";

import { EmptyState } from "@/components/ui/EmptyState";

const LEADERBOARD_EMPTY_COPY =
  "No leaderboard data yet — play some quizzes to populate the ranks.";

export interface LeaderboardEmptyStateProps {
  onRetry?: () => void;
  className?: string;
}

export function LeaderboardEmptyState({
  onRetry,
  className,
}: LeaderboardEmptyStateProps) {
  return (
    <EmptyState
      data-testid="leaderboard-empty-state"
      className={className}
      icon={Trophy}
      title="Leaderboard is empty"
      description={LEADERBOARD_EMPTY_COPY}
      actions={
        onRetry
          ? [
              {
                label: "Retry",
                variant: "outline",
                onClick: onRetry,
              },
            ]
          : [
              {
                label: "Explore Quizzes",
                href: "/quizzes",
                variant: "default",
                icon: Compass,
              },
            ]
      }
    />
  );
}
