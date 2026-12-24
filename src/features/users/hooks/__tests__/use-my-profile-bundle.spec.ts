import { createElement } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/core/ApiError";
import { userControllerGetMyProfileBundle } from "@/lib/api/generated/hooks/users/users";

import { useMyProfileBundle } from "../use-my-profile-bundle";

import type { ReactNode } from "react";

vi.mock("@/lib/api/generated/hooks/users/users", () => ({
  userControllerGetMyProfileBundle: vi.fn(),
}));

const mockedGetMyProfileBundle = vi.mocked(userControllerGetMyProfileBundle);

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

const FULL_BUNDLE = {
  summary: {
    userId: "00000000-0000-7000-8000-000000000001",
    username: "fresh-user",
    displayName: "Fresh User",
    avatarUrl: null,
    bio: null,
    country: null,
    countryCode: null,
    bgImageUrl: null,
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
    xpTotal: 1500,
    level: 2,
    currentLevelXP: 1000,
    nextLevelXP: 2000,
    xpProgressPercent: 50,
    levelTitle: "apprentice" as const,
    levelTitleLocalised: "Apprentice",
    currentStreak: 4,
    longestStreak: 9,
    quizzesCreated: 3,
    quizzesPublished: 2,
    quizzesTaken: 7,
    followers: 11,
    following: 5,
    friends: 1,
  },
  analytics: {
    totalXp: 1500,
    quizzesAuthored: 3,
    quizzesPublished: 2,
    quizzesCompleted: 7,
    averageScorePercent: 80.5,
    perfectScores: 1,
    questionsAnswered: 35,
    correctAnswers: 28,
    accuracyPercent: 80,
    dailyActiveStreak: 4,
    longestDailyStreak: 9,
    lastActiveAt: "2026-08-10T12:00:00.000Z",
    periodStart: "2026-08-01T00:00:00.000Z",
    periodEnd: "2026-08-10T23:59:59.000Z",
    topCategoryId: null,
    topCategoryName: null,
  },
  xpHistory: {
    periodStart: "2026-08-01T00:00:00.000Z",
    periodEnd: "2026-08-10T23:59:59.000Z",
    granularity: "day" as const,
    points: [
      { at: "2026-08-09T00:00:00.000Z", value: 100 },
      { at: "2026-08-10T00:00:00.000Z", value: 200 },
    ],
  },
  recentActivity: [
    {
      id: "a-1",
      type: "quiz_completed",
      at: "2026-08-10T12:00:00.000Z",
      payload: { quizId: "q-1", score: 90 },
    },
  ],
};

function makeApiError(status: number, code = "INTERNAL"): ApiError {
  return new ApiError({
    config: undefined,
    request: undefined,
    response: {
      status,
      data: { code, detail: `Mock ${status}` },
    },
    isAxiosError: true,
    name: "AxiosError",
    message: `Mock ${status}`,
    code,
    toJSON: () => ({}),
  } as unknown as Parameters<typeof ApiError.fromAxios>[0]);
}

describe("useMyProfileBundle — /users/me/profile integration", () => {
  beforeEach(() => {
    mockedGetMyProfileBundle.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls the SDK with the documented contract and exposes the unwrapped bundle", async () => {
    mockedGetMyProfileBundle.mockResolvedValue({
      data: FULL_BUNDLE,
    } as unknown as Awaited<ReturnType<typeof userControllerGetMyProfileBundle>>);

    const { result } = renderHook(() => useMyProfileBundle(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockedGetMyProfileBundle).toHaveBeenCalledTimes(1);
    expect(result.current.summary).toEqual(FULL_BUNDLE.summary);
    expect(result.current.analytics).toEqual(FULL_BUNDLE.analytics);
    expect(result.current.xpHistory).toEqual(FULL_BUNDLE.xpHistory);
    expect(result.current.recentActivity).toEqual(FULL_BUNDLE.recentActivity);
    expect(result.current.notFound).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("maps a 404 to a non-error empty state (notFound=true)", async () => {
    mockedGetMyProfileBundle.mockRejectedValue(
      makeApiError(404, "GLOBAL_NOT_FOUND"),
    );

    const { result } = renderHook(() => useMyProfileBundle(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.notFound).toBe(true);
    expect(result.current.error).toBeNull();
    expect(result.current.summary).toBeNull();
    expect(result.current.analytics).toBeNull();
  });

  it("surfaces a 500 as error and notFound=false so the UI can render the banner", async () => {
    mockedGetMyProfileBundle.mockRejectedValue(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useMyProfileBundle(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.notFound).toBe(false);
    expect(result.current.error).not.toBeNull();
    expect(result.current.error?.status).toBe(500);
  });

  it("exposes a retry() action that reissues the SDK call", async () => {
    mockedGetMyProfileBundle
      .mockRejectedValueOnce(makeApiError(500, "GLOBAL_INTERNAL_ERROR"))
      .mockResolvedValueOnce({
        data: FULL_BUNDLE,
      } as unknown as Awaited<ReturnType<typeof userControllerGetMyProfileBundle>>);

    const { result } = renderHook(() => useMyProfileBundle(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.error).not.toBeNull());

    await result.current.retry();

    await waitFor(() =>
      expect(result.current.summary).toEqual(FULL_BUNDLE.summary),
    );
    expect(mockedGetMyProfileBundle).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeNull();
  });
});
