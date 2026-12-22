import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";

import { useMyQuizReview } from "@/features/reviews/hooks/useMyQuizReview";
import { useQuizReviews } from "@/features/reviews/hooks/useQuizReviews";
import { REVIEW_KEYS } from "@/features/reviews/query-keys";
import { REVIEWS_DEFAULT_LIMIT } from "@/features/reviews/types";

import type { MyReviewDto } from "@/features/reviews/types";

const listQuizReviewsMock = vi.hoisted(() => vi.fn());
const getMyQuizReviewMock = vi.hoisted(() => vi.fn());
const useAuthSessionMock = vi.hoisted(() => vi.fn());

vi.mock("@/features/reviews/services/reviews.service", () => ({
  listQuizReviews: listQuizReviewsMock,
  getMyQuizReview: getMyQuizReviewMock,
}));

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: useAuthSessionMock,
}));

const SESSION_ID = "user-1";
const QUIZ_ID = "quiz-1";

function setBootstrapAuthenticated() {
  useAuthSessionMock.mockReturnValue({
    bootstrapState: "authenticated",
    isAuthenticated: true,
    currentUser: { userId: SESSION_ID, id: SESSION_ID },
  });
}

function setBootstrapUnauthenticated() {
  useAuthSessionMock.mockReturnValue({
    bootstrapState: "unauthenticated",
    isAuthenticated: false,
    currentUser: null,
  });
}

function setBootstrapLoading() {
  useAuthSessionMock.mockReturnValue({
    bootstrapState: "bootstrapping",
    isAuthenticated: false,
    currentUser: null,
  });
}

const sampleMyReview: MyReviewDto = {
  reviewId: "r1",
  quizId: QUIZ_ID,
  quizTitle: "Sample",
  userId: SESSION_ID,
  username: "tester",
  rating: 5,
  comment: "Great",
  createdAt: "2026-08-01T00:00:00.000Z",
  updatedAt: "2026-08-01T00:00:00.000Z",
  helpfulCount: 0,
  id: "r1",
};

function makeApiError(
  status: number,
  code = `CODE_${status}`,
  message = `Mock ${status}`,
): ApiError {
  return new ApiError({
    isAxiosError: true,
    name: "AxiosError",
    message,
    code,
    config: undefined,
    request: undefined,
    response: {
      status,
      statusText: message,
      data: {
        type: "https://api.quiz.local/problems/x",
        title: message,
        status,
        detail: message,
        extensions: { code, requestId: "req-test" },
      },
      headers: {},
      config: undefined as never,
    },
    toJSON: () => ({}),
  } as unknown as Parameters<typeof ApiError.fromAxios>[0]);
}

function makeReview(reviewId: string) {
  return {
    reviewId,
    quizId: "quiz-1",
    userId: "user-1",
    username: "tester",
    userAvatarUrl: null,
    rating: 5,
    comment: `body of ${reviewId}`,
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
    helpfulCount: 0,
  };
}

function mockPageResponse(
  items: ReturnType<typeof makeReview>[],
  opts: { nextCursor?: string | null; hasNextPage?: boolean } = {},
) {
  return {
    data: items,
    meta: {
      pagination: {
        kind: "cursor",
        limit: items.length,
        nextCursor: opts.nextCursor ?? null,
        hasNextPage: opts.hasNextPage ?? false,
      },
    },
  };
}

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return function ReviewsQueryWrapper({
    children,
  }: {
    children: React.ReactNode;
  }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  setBootstrapAuthenticated();
});

afterEach(() => {
  listQuizReviewsMock.mockReset();
  getMyQuizReviewMock.mockReset();
});

describe("useQuizReviews — default mode", () => {
  it("calls listQuizReviews with REVIEWS_DEFAULT_LIMIT and no cursor", async () => {
    listQuizReviewsMock.mockResolvedValue(mockPageResponse([makeReview("r1")]));

    const { result } = renderHook(() => useQuizReviews({ quizId: "quiz-1" }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(listQuizReviewsMock).toHaveBeenCalledWith("quiz-1", {
      cursor: undefined,
      limit: REVIEWS_DEFAULT_LIMIT,
    });
  });

  it("returns items with the id alias after success", async () => {
    listQuizReviewsMock.mockResolvedValue(
      mockPageResponse([makeReview("r1"), makeReview("r2")]),
    );

    const { result } = renderHook(() => useQuizReviews({ quizId: "quiz-1" }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.items.length).toBe(2);
    });

    expect(result.current.items[0]!.id).toBe("r1");
    expect(result.current.items[1]!.id).toBe("r2");
  });

  it("exposes hasMore=true when the server reports hasNextPage", async () => {
    listQuizReviewsMock.mockResolvedValue(
      mockPageResponse([makeReview("r1")], {
        hasNextPage: true,
        nextCursor: "abc",
      }),
    );

    const { result } = renderHook(() => useQuizReviews({ quizId: "quiz-1" }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.hasMore).toBe(true);
  });
});

describe("useQuizReviews — disabled state", () => {
  it("does not fetch when quizId is null", async () => {
    const { result } = renderHook(() => useQuizReviews({ quizId: null }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(listQuizReviewsMock).not.toHaveBeenCalled();
    expect(result.current.items).toEqual([]);
    expect(result.current.error).toBeNull();
  });
});

describe("useQuizReviews — error propagation", () => {
  it("5xx surfaces as ApiError on result.error", async () => {
    listQuizReviewsMock.mockRejectedValue(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useQuizReviews({ quizId: "quiz-1" }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(500);
  });
});

describe("useQuizReviews — cursor pass-through", () => {
  it("forwards the explicit cursor filter to the service", async () => {
    listQuizReviewsMock.mockResolvedValue(mockPageResponse([]));

    const { result } = renderHook(
      () =>
        useQuizReviews({
          quizId: "quiz-1",
          filters: { cursor: "page-2-cursor", limit: 5 },
        }),
      { wrapper: makeWrapper() },
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(listQuizReviewsMock).toHaveBeenCalledWith("quiz-1", {
      cursor: "page-2-cursor",
      limit: 5,
    });
  });
});

describe("REVIEW_KEYS.list — cache key factory", () => {
  it("starts with the reviews + quiz discriminators and embeds the quiz id", () => {
    const key = REVIEW_KEYS.list("quiz-1");
    expect(key[0]).toBe("reviews");
    expect(key[1]).toBe("quiz");
    expect(key[2]).toBe("quiz-1");
  });

  it("embeds cursor + limit when filters are passed", () => {
    const key = REVIEW_KEYS.list("quiz-1", { cursor: "p2", limit: 10 });
    expect(key[3]).toEqual(["p2", 10]);
  });
});

describe("useMyQuizReview — authenticated 200 & 404", () => {
  it("returns the review projection and no error", async () => {
    getMyQuizReviewMock.mockResolvedValue(sampleMyReview);

    const { result } = renderHook(() => useMyQuizReview({ quizId: QUIZ_ID }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.hasResolved).toBe(true);
    });

    expect(result.current.review).toMatchObject(sampleMyReview);
    expect(result.current.error).toBeNull();
    expect(getMyQuizReviewMock).toHaveBeenCalledWith(QUIZ_ID);
  });

  it("returns null without an error on 404 (service-level normalisation)", async () => {
    getMyQuizReviewMock.mockResolvedValue(null);

    const { result } = renderHook(() => useMyQuizReview({ quizId: QUIZ_ID }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.hasResolved).toBe(true);
    });

    expect(result.current.review).toBeNull();
    expect(result.current.error).toBeNull();
  });
});

describe("useMyQuizReview — unauthenticated & disabled", () => {
  it("does not fetch when the viewer is unauthenticated", () => {
    setBootstrapUnauthenticated();

    const { result } = renderHook(() => useMyQuizReview({ quizId: QUIZ_ID }), {
      wrapper: makeWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.hasResolved).toBe(false);
    expect(getMyQuizReviewMock).not.toHaveBeenCalled();
    expect(result.current.review).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("does not fetch when the auth bootstrap is still loading", () => {
    setBootstrapLoading();

    const { result } = renderHook(() => useMyQuizReview({ quizId: QUIZ_ID }), {
      wrapper: makeWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.hasResolved).toBe(false);
    expect(getMyQuizReviewMock).not.toHaveBeenCalled();
  });

  it("disables the fetch when quizId is null", () => {
    const { result } = renderHook(() => useMyQuizReview({ quizId: null }), {
      wrapper: makeWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.hasResolved).toBe(false);
    expect(getMyQuizReviewMock).not.toHaveBeenCalled();
    expect(result.current.review).toBeNull();
  });
});

describe("useMyQuizReview — 5xx, 429 & retry", () => {
  it("5xx surfaces as ApiError and exposes retry", async () => {
    getMyQuizReviewMock.mockRejectedValue(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useMyQuizReview({ quizId: QUIZ_ID }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => {
      expect(result.current.error).toBeInstanceOf(ApiError);
    });

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(500);
    expect(result.current.review).toBeNull();

    getMyQuizReviewMock.mockResolvedValueOnce(sampleMyReview);
    await result.current.retry();
    await waitFor(() => {
      expect(result.current.review).toMatchObject({
        reviewId: sampleMyReview.reviewId,
      });
    });
    expect(result.current.error).toBeNull();
  });

  it("429 surfaces as typed ApiError after the primitive's 3-retry budget", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      getMyQuizReviewMock.mockRejectedValue(
        makeApiError(429, "GLOBAL_RATE_LIMITED"),
      );

      const { result } = renderHook(
        () => useMyQuizReview({ quizId: QUIZ_ID }),
        { wrapper: makeWrapper() },
      );

      await vi.advanceTimersByTimeAsync(2_000);

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(ApiError);
      });

      expect(result.current.error).toBeInstanceOf(ApiError);
      expect((result.current.error as ApiError).status).toBe(429);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("useMyQuizReview — cache key", () => {
  it("changes the cache key when the quiz id or session id changes", () => {
    const k1 = REVIEW_KEYS.mine("quiz-1", SESSION_ID);
    const k2 = REVIEW_KEYS.mine("quiz-2", SESSION_ID);
    expect(k1).not.toEqual(k2);
    expect(k1[2]).toBe("quiz-1");
    expect(k2[2]).toBe("quiz-2");

    const s1 = REVIEW_KEYS.mine("quiz-1", "user-1");
    const s2 = REVIEW_KEYS.mine("quiz-1", "user-2");
    expect(s1).not.toEqual(s2);
  });
});
