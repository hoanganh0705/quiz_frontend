import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";

import { useMyQuizzes } from "@/features/quizzes/hooks/useMyQuizzes";
import { useMyQuizzesAnalytics } from "@/features/quizzes/hooks/useMyQuizzesAnalytics";

const getMyQuizzesMock = vi.hoisted(() => vi.fn());
const getMyQuizzesDraftsMock = vi.hoisted(() => vi.fn());
const getMyQuizzesPublishedMock = vi.hoisted(() => vi.fn());
const getMyQuizAnalyticsMock = vi.hoisted(() => vi.fn());

vi.mock("@/features/quizzes/services/quizzes.service", () => ({
  getMyQuizAnalytics: getMyQuizAnalyticsMock,
  getMyQuizzes: getMyQuizzesMock,
  getMyQuizzesDrafts: getMyQuizzesDraftsMock,
  getMyQuizzesPublished: getMyQuizzesPublishedMock,
}));

function TestProvider({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

function makeApiError(status: number, code = `CODE_${status}`): ApiError {
  return ApiError.fromInput({
    status,
    code,
    message: `Mock ${status}`,
  });
}

function makeListItem(
  overrides: Partial<{
    quizId: string;
    title: string;
    slug: string;
    questionCount: number;
    status: string;
  }> = {},
) {
  return {
    quizId: overrides.quizId ?? "quiz-1",
    title: overrides.title ?? "Test Quiz",
    slug: overrides.slug ?? "test-quiz",
    createdAt: "2025-01-01T00:00:00.000Z",
    updatedAt: "2025-01-02T00:00:00.000Z",
    publishedVersion: {
      questionCount: overrides.questionCount ?? 10,
      status: overrides.status ?? "published",
    },
  };
}

function makeAnalytics(
  overrides: Partial<{
    totalAttempts: number;
    totalReviews: number;
    averageRating: number;
    publishedQuizzes: number;
  }> = {},
) {
  return {
    userId: "user-1",
    totalQuizzes: 5,
    draftQuizzes: 2,
    publishedQuizzes: overrides.publishedQuizzes ?? 3,
    totalAttempts: overrides.totalAttempts ?? 150,
    uniquePlayers: 80,
    averageScore: 72,
    averageRating: overrides.averageRating ?? 4.2,
    totalBookmarks: 30,
    totalReviews: overrides.totalReviews ?? 20,
    lastUpdated: "2025-01-15T00:00:00.000Z",
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  getMyQuizzesMock.mockReset();
  getMyQuizzesDraftsMock.mockReset();
  getMyQuizzesPublishedMock.mockReset();
  getMyQuizAnalyticsMock.mockReset();
});

describe("useMyQuizzes — all tab (default)", () => {
  it("isLoading is true before query resolves", () => {
    getMyQuizzesMock.mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useMyQuizzes(), {
      wrapper: TestProvider,
    });

    expect(result.current.isLoading).toBe(true);
  });

  it("returns all documented fields after resolving", async () => {
    getMyQuizzesMock.mockResolvedValue({
      data: [makeListItem()],
      meta: {
        pagination: {
          kind: "cursor",
          limit: 20,
          nextCursor: null,
          hasNextPage: false,
        },
      },
    });

    const { result } = renderHook(() => useMyQuizzes(), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const r = result.current;
    expect(Array.isArray(r.items)).toBe(true);
    expect(typeof r.isLoading).toBe("boolean");
    expect(typeof r.isLoadingMore).toBe("boolean");
    expect(typeof r.hasMore).toBe("boolean");
    expect(typeof r.loadMore).toBe("function");
    expect(typeof r.refresh).toBe("function");
  });

  it("returns an empty items array on 404", async () => {
    getMyQuizzesMock.mockRejectedValue(makeApiError(404, "NOT_FOUND"));

    const { result } = renderHook(() => useMyQuizzes(), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.items).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("5xx error surfaces as ApiError", async () => {
    getMyQuizzesMock.mockRejectedValue(
      makeApiError(500, "INTERNAL_SERVER_ERROR"),
    );

    const { result } = renderHook(() => useMyQuizzes(), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(500);
  });
});

describe("useMyQuizzes — drafts tab", () => {
  it("isLoading is true before query resolves", () => {
    getMyQuizzesDraftsMock.mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useMyQuizzes({ tab: "drafts" }), {
      wrapper: TestProvider,
    });

    expect(result.current.isLoading).toBe(true);
  });

  it("returns all documented fields after resolving", async () => {
    getMyQuizzesDraftsMock.mockResolvedValue({
      data: [
        makeListItem({
          quizId: "quiz-draft-1",
          title: "Draft Quiz",
          slug: "draft-quiz",
          questionCount: 5,
          status: "draft",
        }),
      ],
      meta: {
        pagination: {
          kind: "cursor",
          limit: 20,
          nextCursor: null,
          hasNextPage: false,
        },
      },
    });

    const { result } = renderHook(() => useMyQuizzes({ tab: "drafts" }), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const r = result.current;
    expect(Array.isArray(r.items)).toBe(true);
    expect(typeof r.isLoading).toBe("boolean");
    expect(typeof r.isLoadingMore).toBe("boolean");
    expect(typeof r.hasMore).toBe("boolean");
    expect(typeof r.loadMore).toBe("function");
    expect(typeof r.refresh).toBe("function");
  });

  it("returns an empty items array on 404", async () => {
    getMyQuizzesDraftsMock.mockRejectedValue(makeApiError(404, "NOT_FOUND"));

    const { result } = renderHook(() => useMyQuizzes({ tab: "drafts" }), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.items).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("5xx error surfaces as ApiError", async () => {
    getMyQuizzesDraftsMock.mockRejectedValue(
      makeApiError(500, "INTERNAL_SERVER_ERROR"),
    );

    const { result } = renderHook(() => useMyQuizzes({ tab: "drafts" }), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(500);
  });
});

describe("useMyQuizzes — published tab", () => {
  it("isLoading is true before query resolves", () => {
    getMyQuizzesPublishedMock.mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useMyQuizzes({ tab: "published" }), {
      wrapper: TestProvider,
    });

    expect(result.current.isLoading).toBe(true);
  });

  it("returns all documented fields after resolving", async () => {
    getMyQuizzesPublishedMock.mockResolvedValue({
      data: [
        makeListItem({
          quizId: "quiz-pub-1",
          title: "Published Quiz",
          slug: "published-quiz",
          questionCount: 15,
          status: "published",
        }),
      ],
      meta: {
        pagination: {
          kind: "cursor",
          limit: 20,
          nextCursor: null,
          hasNextPage: false,
        },
      },
    });

    const { result } = renderHook(() => useMyQuizzes({ tab: "published" }), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const r = result.current;
    expect(Array.isArray(r.items)).toBe(true);
    expect(typeof r.isLoading).toBe("boolean");
    expect(typeof r.isLoadingMore).toBe("boolean");
    expect(typeof r.hasMore).toBe("boolean");
    expect(typeof r.loadMore).toBe("function");
    expect(typeof r.refresh).toBe("function");
  });

  it("returns an empty items array on 404", async () => {
    getMyQuizzesPublishedMock.mockRejectedValue(makeApiError(404, "NOT_FOUND"));

    const { result } = renderHook(() => useMyQuizzes({ tab: "published" }), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.items).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("5xx error surfaces as ApiError", async () => {
    getMyQuizzesPublishedMock.mockRejectedValue(
      makeApiError(500, "INTERNAL_SERVER_ERROR"),
    );

    const { result } = renderHook(() => useMyQuizzes({ tab: "published" }), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(500);
  });
});

describe("useMyQuizzesAnalytics", () => {
  it("analytics is null before query resolves", () => {
    getMyQuizAnalyticsMock.mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useMyQuizzesAnalytics(), {
      wrapper: TestProvider,
    });

    expect(result.current.analytics).toBeNull();
  });

  it("analytics is returned with correct fields after resolving", async () => {
    const fixture = makeAnalytics({ totalAttempts: 100, averageRating: 4.5 });
    getMyQuizAnalyticsMock.mockResolvedValue({ data: fixture });

    const { result } = renderHook(() => useMyQuizzesAnalytics(), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.analytics).not.toBeNull();
    });

    expect(result.current.analytics!.totalAttempts).toBe(100);
    expect(result.current.analytics!.averageRating).toBe(4.5);
    expect(result.current.error ?? null).toBeNull();
  });

  it("analytics is null on 404 (enables 'No activity yet' empty state)", async () => {
    getMyQuizAnalyticsMock.mockRejectedValue(makeApiError(404, "NOT_FOUND"));

    const { result } = renderHook(() => useMyQuizzesAnalytics(), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.analytics).toBeNull();
    expect(result.current.error ?? null).toBeNull();
  });

  it("5xx error is not swallowed — it propagates as ApiError", async () => {
    getMyQuizAnalyticsMock.mockRejectedValue(
      makeApiError(500, "INTERNAL_SERVER_ERROR"),
    );

    const { result } = renderHook(() => useMyQuizzesAnalytics(), {
      wrapper: TestProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(500);
  });
});
