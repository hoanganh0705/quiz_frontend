import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AchievementsPage } from "@/features/achievements/components/AchievementsPage";

const mockRouterReplace = vi.fn();
const mockSearchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockRouterReplace }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/achievements",
}));

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => ({
    isAuthenticated: false,
    bootstrapState: "unauthenticated",
  }),
}));

vi.mock("@/features/achievements/components/BadgeGallery", () => ({
  BadgeGallery: () => <div data-testid="badge-gallery-stub" />,
}));
vi.mock("@/features/achievements/components/EarnedBadgeList", () => ({
  EarnedBadgeList: () => <div data-testid="earned-badge-list-stub" />,
}));
vi.mock("@/features/achievements/components/AchievementHistory", () => ({
  AchievementHistory: () => <div data-testid="achievement-history-stub" />,
}));

const mockUseAchievementNotificationRevalidation = vi.fn();
vi.mock(
  "@/features/achievements/hooks/useAchievementNotificationRevalidation",
  () => ({
    useAchievementNotificationRevalidation: () =>
      mockUseAchievementNotificationRevalidation(),
  }),
);

const mockUseAchievementFocusRevalidation = vi.fn();
vi.mock(
  "@/features/achievements/hooks/useAchievementFocusRevalidation",
  () => ({
    useAchievementFocusRevalidation: () =>
      mockUseAchievementFocusRevalidation(),
  }),
);

describe("AchievementsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the live composition with catalog, earned, and history panels", () => {
    render(<AchievementsPage />);

    expect(screen.getByTestId("achievements-page")).toBeInTheDocument();
    expect(screen.getByTestId("badge-gallery-stub")).toBeInTheDocument();
    expect(screen.getByTestId("earned-badge-list-stub")).toBeInTheDocument();
    expect(screen.getByTestId("achievement-history-stub")).toBeInTheDocument();
  });

  it("mounts both revalidation bridges", () => {
    render(<AchievementsPage />);

    expect(mockUseAchievementNotificationRevalidation).toHaveBeenCalledTimes(1);
    expect(mockUseAchievementFocusRevalidation).toHaveBeenCalledTimes(1);
  });

  it("renders tab triggers and allows tab switching", () => {
    render(<AchievementsPage />);

    const catalogTab = screen.getByRole("tab", { name: /Badge Catalog/i });
    const earnedTab = screen.getByRole("tab", { name: /My Badges/i });
    const historyTab = screen.getByRole("tab", { name: /History/i });

    expect(catalogTab).toBeInTheDocument();
    expect(earnedTab).toBeInTheDocument();
    expect(historyTab).toBeInTheDocument();

    expect(catalogTab).toHaveAttribute("data-state", "active");

    fireEvent.mouseDown(earnedTab, { button: 0, ctrlKey: false });
    expect(mockRouterReplace).toHaveBeenCalledWith("/achievements?tab=earned", {
      scroll: false,
    });
  });
});
