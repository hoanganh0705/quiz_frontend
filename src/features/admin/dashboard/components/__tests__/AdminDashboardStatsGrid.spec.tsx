import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { AdminDashboardStatsGrid } from "../AdminDashboardStatsGrid";

const mockUseAdminDashboardStats = vi.fn();

vi.mock("@/features/admin/dashboard/hooks/useAdminDashboardStats", () => ({
  useAdminDashboardStats: () => mockUseAdminDashboardStats(),
}));

describe("AdminDashboardStatsGrid", () => {
  it("renders loading skeleton when fetching", () => {
    mockUseAdminDashboardStats.mockReturnValue({
      stats: null,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });

    render(<AdminDashboardStatsGrid />);

    expect(
      screen.getByTestId("admin-dashboard-stats-skeleton"),
    ).toBeInTheDocument();
  });

  it("renders error banner and retries on click", () => {
    const refetch = vi.fn();
    mockUseAdminDashboardStats.mockReturnValue({
      stats: null,
      isLoading: false,
      error: new Error("Server unavailable"),
      refetch,
    });

    render(<AdminDashboardStatsGrid />);

    expect(
      screen.getByTestId("admin-dashboard-stats-error"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("admin-dashboard-stats-retry"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("renders live aggregate KPI cards", () => {
    mockUseAdminDashboardStats.mockReturnValue({
      stats: {
        totalUsers: 1420,
        newUsersLast7Days: 48,
        totalQuizzes: 315,
        publishedQuizzes: 280,
        totalAttempts: 9840,
        completedAttempts: 8420,
        averageScore: 76.4,
        openTournaments: 4,
        auditEventsLast24Hours: 67,
        generatedAt: "2026-11-30T00:00:00.000Z",
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<AdminDashboardStatsGrid />);

    expect(screen.getByTestId("admin-dashboard-stats")).toBeInTheDocument();
    expect(screen.getByText("1,420")).toBeInTheDocument();
    expect(screen.getByText("+48 in last 7 days")).toBeInTheDocument();
    expect(screen.getByText("280")).toBeInTheDocument();
    expect(screen.getByText("8,420")).toBeInTheDocument();
    expect(screen.getByText("76.4% avg score")).toBeInTheDocument();
    expect(screen.getByText("67 audit events (24h)")).toBeInTheDocument();
  });
});
