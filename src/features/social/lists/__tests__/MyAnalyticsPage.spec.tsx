import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import { MyAnalyticsPage } from "../MyAnalyticsPage";

const mockUseAuthSession = vi.fn();
const mockUsePeriodFilter = vi.fn();
const mockUseMySocialAnalytics = vi.fn();

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => mockUseAuthSession(),
}));

vi.mock("@/features/social/hooks/usePeriodFilter", () => ({
  usePeriodFilter: () => mockUsePeriodFilter(),
}));

vi.mock("@/features/social/hooks/useMySocialAnalytics", () => ({
  useMySocialAnalytics: (period: string) => mockUseMySocialAnalytics(period),
}));

vi.mock("@/features/social/components/AnalyticsPeriodFilter", () => ({
  AnalyticsPeriodFilter: () => <div data-testid="analytics-period-filter" />,
}));

describe("MyAnalyticsPage", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders all live social analytics widgets without suppressing zero-catalog widgets", () => {
    mockUseAuthSession.mockReturnValue({
      isAuthenticated: true,
      currentUser: { userId: "user-1" },
    });
    mockUsePeriodFilter.mockReturnValue({
      period: "week",
      setPeriod: vi.fn(),
    });
    mockUseMySocialAnalytics.mockReturnValue({
      analytics: {
        friends: 12,
        followers: 45,
        following: 30,
        growth30Days: 6,
        quizzesPublished: 4,
        attemptsCompleted: 28,
        achievementsEarned: 9,
        rankingXp: 850,
        socialScore: 199,
      },
      isLoading: false,
      isStale: false,
      error: null,
      retry: vi.fn(),
      staleness: "fresh",
    });

    render(<MyAnalyticsPage />);

    expect(mockUseMySocialAnalytics).toHaveBeenCalledWith("week");
    expect(screen.getByTestId("analytics-chart-friend_count")).toHaveTextContent("12");
    expect(screen.getByTestId("analytics-chart-growth_30_days")).toHaveTextContent("6");
    expect(screen.getByTestId("analytics-chart-achievements_earned")).toHaveTextContent("9");
    expect(screen.getByTestId("analytics-chart-ranking_xp")).toHaveTextContent("850");
    expect(screen.getByTestId("analytics-chart-social_score")).toHaveTextContent("199");
  });
});
