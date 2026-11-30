import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import axe from "axe-core";

import { ApiError } from "@/lib/api";

import { DailyChallengePage } from "@/features/daily-challenge/components/DailyChallengePage";

const useDailyChallengeTodayMock = vi.fn();
const useDailyChallengeHistoryMock = vi.fn();
const useDailyChallengeStreakViewMock = vi.fn();

vi.mock("@/features/daily-challenge/hooks/useDailyChallengeToday", () => ({
  useDailyChallengeToday: () => useDailyChallengeTodayMock(),
}));

vi.mock("@/features/daily-challenge/hooks/useDailyChallengeHistory", () => ({
  useDailyChallengeHistory: () => useDailyChallengeHistoryMock(),
}));

vi.mock("@/features/daily-challenge/hooks/useDailyChallengeStreakView", () => ({
  useDailyChallengeStreakView: () => useDailyChallengeStreakViewMock(),
}));

const STRUCTURAL_RULES = [
  "aria-allowed-attr",
  "aria-required-attr",
  "aria-required-children",
  "aria-required-parent",
  "aria-roles",
  "aria-valid-attr",
  "aria-valid-attr-value",
  "button-name",
  "bypass",
  "document-title",
  "duplicate-id",
  "empty-heading",
  "heading-order",
  "html-has-lang",
  "html-lang-valid",
  "image-alt",
  "input-image-alt",
  "label",
  "link-name",
  "list",
  "listitem",
  "meta-refresh",
  "region",
] as const;

async function runAxe(container: Element) {
  return axe.run(container, {
    runOnly: { type: "rule", values: STRUCTURAL_RULES as unknown as string[] },
  });
}

function auditSeriousOrCritical(results: Awaited<ReturnType<typeof runAxe>>) {
  return results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
}

function makeApiError(status: number): ApiError {
  return new ApiError({
    isAxiosError: true,
    name: "AxiosError",
    message: `Mock ${status}`,
    code: `CODE_${status}`,
    config: undefined,
    request: undefined,
    response: {
      status,
      data: { code: `CODE_${status}`, detail: "fixture" },
    },
    toJSON: () => ({}),
  } as unknown as Parameters<typeof ApiError.fromAxios>[0]);
}

function makeChallenge() {
  return {
    id: "challenge-1",
    date: "2026-08-02T00:00:00.000Z",
    quizId: "quiz-1",
    category: "Science",
    totalQuestions: 5,
    rewardXp: 100,
  };
}

beforeEach(() => {
  useDailyChallengeTodayMock.mockReturnValue({
    challenge: null,
    isLoading: false,
    error: null,
    isMissingEndpoint: true,
    isNotFound: false,
    refresh: async () => {},
    isRetrying: false,
  });
  useDailyChallengeHistoryMock.mockReturnValue({
    items: [],
    isLoading: false,
    isLoadingMore: false,
    hasMore: false,
    loadMore: () => {},
    error: null,
    isMissingEndpoint: true,
    refresh: async () => {},
    retryBannerVisible: false,
    mutate: async () => {},
  });
  useDailyChallengeStreakViewMock.mockReturnValue({
    streak: null,
    isAuthenticated: false,
  });
});

afterEach(() => {
  cleanup();
});

describe("DailyChallengePage — axe a11y audit", () => {
  it("(1) placeholder surface: no serious or critical violations", async () => {
    const { container } = render(
      <DailyChallengePage flagValue="placeholder" />,
    );
    const results = await runAxe(container);
    const blockers = auditSeriousOrCritical(results);
    expect(
      blockers,
      `axe blockers:\n${JSON.stringify(blockers, null, 2)}`,
    ).toHaveLength(0);
  });

  it("(2) loading skeleton: no serious or critical violations", async () => {
    useDailyChallengeTodayMock.mockReturnValue({
      challenge: null,
      isLoading: true,
      error: null,
      isMissingEndpoint: false,
      isNotFound: false,
      refresh: async () => {},
      isRetrying: false,
    });
    useDailyChallengeHistoryMock.mockReturnValue({
      items: [],
      isLoading: true,
      isLoadingMore: false,
      hasMore: false,
      loadMore: () => {},
      error: null,
      isMissingEndpoint: false,
      refresh: async () => {},
      retryBannerVisible: false,
      mutate: async () => {},
    });

    const { container } = render(<DailyChallengePage flagValue="v1" />);
    const results = await runAxe(container);
    const blockers = auditSeriousOrCritical(results);
    expect(
      blockers,
      `axe blockers:\n${JSON.stringify(blockers, null, 2)}`,
    ).toHaveLength(0);
  });

  it("(3) live surface (authenticated): no serious or critical violations", async () => {
    useDailyChallengeTodayMock.mockReturnValue({
      challenge: makeChallenge(),
      isLoading: false,
      error: null,
      isMissingEndpoint: false,
      isNotFound: false,
      refresh: async () => {},
      isRetrying: false,
    });
    useDailyChallengeHistoryMock.mockReturnValue({
      items: [
        {
          id: "h-1",
          date: "2026-08-01T00:00:00.000Z",
          category: "Math",
          score: 80,
          rank: 5,
          isTopTen: true,
        },
      ],
      isLoading: false,
      isLoadingMore: false,
      hasMore: false,
      loadMore: () => {},
      error: null,
      isMissingEndpoint: false,
      refresh: async () => {},
      retryBannerVisible: false,
      mutate: async () => {},
    });
    useDailyChallengeStreakViewMock.mockReturnValue({
      streak: 7,
      isAuthenticated: true,
    });

    const { container } = render(<DailyChallengePage flagValue="v1" />);
    const results = await runAxe(container);
    const blockers = auditSeriousOrCritical(results);
    expect(
      blockers,
      `axe blockers:\n${JSON.stringify(blockers, null, 2)}`,
    ).toHaveLength(0);
  });

  it("(4) live surface (unauthenticated): no serious or critical violations", async () => {
    useDailyChallengeTodayMock.mockReturnValue({
      challenge: makeChallenge(),
      isLoading: false,
      error: null,
      isMissingEndpoint: false,
      isNotFound: false,
      refresh: async () => {},
      isRetrying: false,
    });
    useDailyChallengeHistoryMock.mockReturnValue({
      items: [],
      isLoading: false,
      isLoadingMore: false,
      hasMore: false,
      loadMore: () => {},
      error: null,
      isMissingEndpoint: false,
      refresh: async () => {},
      retryBannerVisible: false,
      mutate: async () => {},
    });
    useDailyChallengeStreakViewMock.mockReturnValue({
      streak: null,
      isAuthenticated: false,
    });

    const { container } = render(<DailyChallengePage flagValue="v1" />);
    const results = await runAxe(container);
    const blockers = auditSeriousOrCritical(results);
    expect(
      blockers,
      `axe blockers:\n${JSON.stringify(blockers, null, 2)}`,
    ).toHaveLength(0);
  });

  it("(5) 5xx error: no serious or critical violations", async () => {
    useDailyChallengeTodayMock.mockReturnValue({
      challenge: null,
      isLoading: false,
      error: makeApiError(500),
      isMissingEndpoint: false,
      isNotFound: false,
      refresh: async () => {},
      isRetrying: false,
    });

    const { container } = render(<DailyChallengePage flagValue="v1" />);
    const results = await runAxe(container);
    const blockers = auditSeriousOrCritical(results);
    expect(
      blockers,
      `axe blockers:\n${JSON.stringify(blockers, null, 2)}`,
    ).toHaveLength(0);
  });

  it("(6) empty state (challenge is null, history is empty): no serious or critical violations", async () => {
    useDailyChallengeTodayMock.mockReturnValue({
      challenge: null,
      isLoading: false,
      error: null,
      isMissingEndpoint: false,
      isNotFound: false,
      refresh: async () => {},
      isRetrying: false,
    });
    useDailyChallengeHistoryMock.mockReturnValue({
      items: [],
      isLoading: false,
      isLoadingMore: false,
      hasMore: false,
      loadMore: () => {},
      error: null,
      isMissingEndpoint: false,
      refresh: async () => {},
      retryBannerVisible: false,
      mutate: async () => {},
    });

    const { container } = render(<DailyChallengePage flagValue="v1" />);
    const results = await runAxe(container);
    const blockers = auditSeriousOrCritical(results);
    expect(
      blockers,
      `axe blockers:\n${JSON.stringify(blockers, null, 2)}`,
    ).toHaveLength(0);
  });

  it("(7) InfoCard streak renders singular/plural labels cleanly without duplicate streak pill", () => {
    useDailyChallengeTodayMock.mockReturnValue({
      challenge: makeChallenge(),
      isLoading: false,
      error: null,
      isMissingEndpoint: false,
      isNotFound: false,
      refresh: async () => {},
      isRetrying: false,
    });
    useDailyChallengeHistoryMock.mockReturnValue({
      items: [],
      isLoading: false,
      isLoadingMore: false,
      hasMore: false,
      loadMore: () => {},
      error: null,
      isMissingEndpoint: false,
      refresh: async () => {},
      retryBannerVisible: false,
      mutate: async () => {},
    });
    useDailyChallengeStreakViewMock.mockReturnValue({
      streak: 7,
      isAuthenticated: true,
    });

    const { container, rerender } = render(
      <DailyChallengePage flagValue="v1" />,
    );
    expect(container.textContent).toContain("7 Days");
    expect(
      container.querySelector(
        '[data-testid="daily-challenge-streak-indicator"]',
      ),
    ).toBeNull();

    useDailyChallengeStreakViewMock.mockReturnValue({
      streak: 1,
      isAuthenticated: true,
    });
    rerender(<DailyChallengePage flagValue="v1" />);
    expect(container.textContent).toContain("1 Day");
    expect(
      container.querySelector(
        '[data-testid="daily-challenge-streak-indicator"]',
      ),
    ).toBeNull();
  });
});
