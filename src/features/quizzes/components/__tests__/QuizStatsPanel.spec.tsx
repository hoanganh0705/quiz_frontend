import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { QuizStatsPanel } from "../QuizStatsPanel";

import type { QuizStatsResponseDto } from "@/lib/api/generated/schemas/quizStatsResponseDto";

function makeStats(
  overrides: Partial<QuizStatsResponseDto> = {},
): QuizStatsResponseDto {
  return {
    quizId: "quiz-1",
    totalAttempts: 42,
    uniquePlayers: 30,
    averageScore: 81.5,
    averageRating: 4.7,
    bookmarkCount: 12,
    completionRate: 90.0,
    popularityScore: 88.2,
    trendingScore: 72.4,
    commentsCount: 5,
    recentActivity: [
      {
        date: "2026-11-28",
        attempts: 10,
        completions: 8,
        uniquePlayers: 9,
      },
      {
        date: "2026-11-29",
        attempts: 18,
        completions: 15,
        uniquePlayers: 14,
      },
      {
        date: "2026-11-30",
        attempts: 14,
        completions: 12,
        uniquePlayers: 11,
      },
    ],
    ...overrides,
  };
}

describe("QuizStatsPanel", () => {
  it("renders the 30-day activity trend chart when recentActivity has attempts", () => {
    render(<QuizStatsPanel stats={makeStats()} />);

    expect(screen.getByTestId("quiz-stats-trend-chart")).toBeInTheDocument();
    expect(screen.getByText(/Activity trend \(last 3 days\)/)).toBeInTheDocument();
    expect(screen.getByText(/Peak: 18 on Nov 29, 2026/)).toBeInTheDocument();
    expect(
      screen.queryByTestId("quiz-stats-trend-placeholder"),
    ).not.toBeInTheDocument();
  });

  it("renders the empty state when recentActivity has no attempts", () => {
    render(
      <QuizStatsPanel
        stats={makeStats({
          totalAttempts: 0,
          recentActivity: [
            {
              date: "2026-11-30",
              attempts: 0,
              completions: 0,
              uniquePlayers: 0,
            },
          ],
        })}
      />,
    );

    expect(screen.getByTestId("quiz-stats-trend-empty")).toBeInTheDocument();
    expect(
      screen.queryByText(/Historical activity is not available yet/i),
    ).not.toBeInTheDocument();
  });
});
