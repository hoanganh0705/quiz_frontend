import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAchievementHistory } from "@/features/achievements/hooks/useAchievementHistory";

const mockGetMyAchievementHistory = vi.fn();
vi.mock("@/features/achievements/services/achievements.service", () => ({
  getMyAchievementHistory: (...args: unknown[]) =>
    mockGetMyAchievementHistory(...args),
}));

const mockUseAuthSession = vi.fn();
vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => mockUseAuthSession(),
}));

function authenticated() {
  mockUseAuthSession.mockReturnValue({
    bootstrapState: "authenticated",
    isAuthenticated: true,
    currentUser: { userId: "user-123", id: "user-123" },
  });
}

function unauthenticated() {
  mockUseAuthSession.mockReturnValue({
    bootstrapState: "unauthenticated",
    isAuthenticated: false,
    currentUser: null,
  });
}

describe("useAchievementHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authenticated();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns safe fallback when unauthenticated", () => {
    unauthenticated();

    const { result } = renderHook(() => useAchievementHistory());

    expect(result.current.items).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.hasMore).toBe(false);
  });

  it("does not call service when unauthenticated", async () => {
    unauthenticated();

    renderHook(() => useAchievementHistory());

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(mockGetMyAchievementHistory).not.toHaveBeenCalled();
  });

  it("projects paginated service response to AchievementHistoryEntry[]", async () => {
    mockGetMyAchievementHistory.mockResolvedValueOnce({
      items: [
        {
          badgeId: "first-quiz",
          badgeName: "First Quiz",
          earnedAt: "2025-03-01T00:00:00Z",
        },
      ],
      pagination: { page: 1, limit: 20, total: 1, hasMore: false },
    });

    const { result } = renderHook(() => useAchievementHistory());

    await waitFor(() => {
      expect(result.current.items.length).toBe(1);
    });

    expect(result.current.items[0]?.id).toBe("first-quiz");
    expect(result.current.items[0]?.code).toBe("first-quiz");
    expect(result.current.hasMore).toBe(false);
  });

  it("exposes hasMore: true when server indicates more pages exist", async () => {
    mockGetMyAchievementHistory.mockResolvedValue({
      items: [
        {
          badgeId: "first-quiz",
          badgeName: "First Quiz",
          earnedAt: "2025-03-01T00:00:00Z",
        },
      ],
      pagination: { page: 1, limit: 20, total: 50, hasMore: true },
    });

    const { result } = renderHook(() => useAchievementHistory({ limit: 15 }));

    await waitFor(() => {
      expect(result.current.items.length).toBe(1);
    });

    expect(result.current.hasMore).toBe(true);
  });
});
