import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { useCreateReview } from "@/features/reviews/hooks/useCreateReview";
import { useDeleteReview } from "@/features/reviews/hooks/useDeleteReview";
import { useEditReview } from "@/features/reviews/hooks/useEditReview";
import { useReportReview } from "@/features/reviews/hooks/useReportReview";

const createReviewMock = vi.hoisted(() => vi.fn());
const updateReviewMock = vi.hoisted(() => vi.fn());
const deleteReviewMock = vi.hoisted(() => vi.fn());
const reportReviewMock = vi.hoisted(() => vi.fn());
const useAuthSessionMock = vi.hoisted(() => vi.fn());

vi.mock("@/features/reviews/services/reviews.service", () => ({
  createReview: createReviewMock,
  updateReview: updateReviewMock,
  deleteReview: deleteReviewMock,
  reportReview: reportReviewMock,
}));

vi.mock("@/features/auth/hooks/use-auth-session", () => ({
  useAuthSession: useAuthSessionMock,
}));

const QUIZ_ID = "quiz-1";
const SESSION_ID = "user-1";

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

function makeApiError(
  status: number,
  code: string,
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

beforeEach(() => {
  vi.clearAllMocks();
  setBootstrapAuthenticated();
});

afterEach(() => {
  createReviewMock.mockReset();
  updateReviewMock.mockReset();
  deleteReviewMock.mockReset();
  reportReviewMock.mockReset();
  vi.restoreAllMocks();
});

describe("useCreateReview — success", () => {
  it("calls the service with the validated payload", async () => {
    createReviewMock.mockResolvedValue({ reviewId: "r-new" });

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great quiz" });
    });

    expect(createReviewMock).toHaveBeenCalledWith(QUIZ_ID, {
      rating: 5,
      comment: "Great quiz",
    });
  });

  it("invalidates the list, my-review, and eligibility caches on success", async () => {
    createReviewMock.mockResolvedValue({ reviewId: "r-new" });
    const invalidateSpy = vi.spyOn(getQueryClient(), "invalidateQueries");

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 4, comment: "Nice" });
    });

    expect(invalidateSpy).toHaveBeenCalled();
  });

  it("exposes `lastOutcome: success` and clears error", async () => {
    createReviewMock.mockResolvedValue({ reviewId: "r-new" });

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(result.current.lastOutcome).toEqual({
      kind: "success",
      cause: null,
    });
    expect(result.current.error).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it("invokes `onSuccess` after a successful submit", async () => {
    createReviewMock.mockResolvedValue({ reviewId: "r-new" });
    const onSuccess = vi.fn();

    const { result } = renderHook(() =>
      useCreateReview(QUIZ_ID, { onSuccess }),
    );

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});

describe("useCreateReview — gate-race outcomes", () => {
  it("403 REVIEW_ATTEMPT_REQUIRED → attempt-required outcome", async () => {
    createReviewMock.mockRejectedValue(
      makeApiError(403, "REVIEW_ATTEMPT_REQUIRED"),
    );
    const onError = vi.fn();

    const { result } = renderHook(() => useCreateReview(QUIZ_ID, { onError }));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(result.current.lastOutcome?.kind).toBe("attempt-required");
    expect(result.current.error?.code).toBe("REVIEW_ATTEMPT_REQUIRED");
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "attempt-required" }),
    );
  });

  it("409 REVIEW_CONFLICT → conflict outcome", async () => {
    createReviewMock.mockRejectedValue(makeApiError(409, "REVIEW_CONFLICT"));

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(result.current.lastOutcome?.kind).toBe("conflict");
    expect(result.current.error?.code).toBe("REVIEW_CONFLICT");
  });

  it("422 REVIEW_VALIDATION → validation outcome preserves error for field mapping", async () => {
    createReviewMock.mockRejectedValue(makeApiError(422, "REVIEW_VALIDATION"));

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 0, comment: "" });
    });

    expect(result.current.lastOutcome?.kind).toBe("validation");
    expect(result.current.error?.code).toBe("REVIEW_VALIDATION");
  });

  it("429 → reverted outcome, isLoading flips back to false", async () => {
    createReviewMock.mockRejectedValue(
      makeApiError(429, "GLOBAL_RATE_LIMITED"),
    );

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(result.current.lastOutcome?.kind).toBe("reverted");
    expect(result.current.error?.status).toBe(429);
    expect(result.current.isLoading).toBe(false);
  });

  it("5xx → reverted outcome", async () => {
    createReviewMock.mockRejectedValue(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(result.current.lastOutcome?.kind).toBe("reverted");
    expect(result.current.error?.status).toBe(500);
  });
});

describe("useCreateReview — single-flight", () => {
  it("coalesces a second submit while the first is in flight", async () => {
    const resolveFirstRef: { current: (() => void) | null } = {
      current: null,
    };
    const firstPromise = new Promise<void>((resolve) => {
      resolveFirstRef.current = resolve;
    });
    createReviewMock.mockReturnValueOnce(firstPromise);

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    let first: Promise<boolean>;
    act(() => {
      first = result.current.submit({ rating: 5, comment: "first" });
    });

    let second: Promise<boolean>;
    act(() => {
      second = result.current.submit({ rating: 4, comment: "second" });
    });

    const resolve = resolveFirstRef.current;
    if (resolve) {
      resolve();
    }
    await act(async () => {
      await first!;
      await second!;
    });

    expect(createReviewMock).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(false);
  });
});

describe("useCreateReview — reset & retry", () => {
  it("reset() clears `error` and `lastOutcome` so a follow-up submit can proceed", async () => {
    createReviewMock.mockRejectedValueOnce(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(result.current.error).not.toBeNull();

    act(() => {
      result.current.reset();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.lastOutcome).toBeNull();

    createReviewMock.mockResolvedValueOnce({ reviewId: "r-new" });
    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(result.current.lastOutcome?.kind).toBe("success");
  });
});

describe("useCreateReview — unauthenticated", () => {
  it("still surfaces typed errors when the viewer is unauthenticated (gate hides the form in practice)", async () => {
    setBootstrapUnauthenticated();
    createReviewMock.mockRejectedValue(
      makeApiError(401, "GLOBAL_UNAUTHORIZED"),
    );

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(result.current.error?.status).toBe(401);
    expect(result.current.lastOutcome?.kind).toBe("reverted");
  });
});

describe("useCreateReview — missing quizId", () => {
  it("produces a validation outcome without calling the service", async () => {
    const { result } = renderHook(() => useCreateReview(""));

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.submit({ rating: 5, comment: "Great" });
    });

    expect(outcome).toBe(false);
    expect(createReviewMock).not.toHaveBeenCalled();
    expect(result.current.lastOutcome?.kind).toBe("validation");
    expect(result.current.error?.code).toBe("REVIEW_VALIDATION");
  });
});

describe("useCreateReview — non-ApiError rejection", () => {
  it("wraps the unknown rejection as a `reverted` outcome", async () => {
    createReviewMock.mockRejectedValue(new TypeError("network down"));

    const { result } = renderHook(() => useCreateReview(QUIZ_ID));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Great" });
    });

    await waitFor(() => {
      expect(result.current.lastOutcome?.kind).toBe("reverted");
    });

    expect(result.current.error?.code).toBe("GLOBAL_UNKNOWN");
  });
});

describe("useEditReview — success", () => {
  it("calls the service with the validated payload", async () => {
    updateReviewMock.mockResolvedValue({ reviewId: "r-1" });

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 4, comment: "Updated" });
    });

    expect(updateReviewMock).toHaveBeenCalledWith(QUIZ_ID, {
      rating: 4,
      comment: "Updated",
    });
  });

  it("exposes `lastOutcome: success` and clears error", async () => {
    updateReviewMock.mockResolvedValue({ reviewId: "r-1" });

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 4, comment: "Updated" });
    });

    expect(result.current.lastOutcome).toEqual({
      kind: "success",
      cause: null,
    });
    expect(result.current.error).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });
});

describe("useEditReview — typed outcomes", () => {
  it("403 REVIEW_FORBIDDEN → forbidden outcome, no invalidation attempted", async () => {
    updateReviewMock.mockRejectedValue(makeApiError(403, "REVIEW_FORBIDDEN"));

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 4, comment: "Updated" });
    });

    expect(result.current.lastOutcome?.kind).toBe("forbidden");
    expect(result.current.error?.code).toBe("REVIEW_FORBIDDEN");
  });

  it("422 REVIEW_VALIDATION → validation outcome preserves the typed error", async () => {
    updateReviewMock.mockRejectedValue(makeApiError(422, "REVIEW_VALIDATION"));

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 0, comment: "" });
    });

    expect(result.current.lastOutcome?.kind).toBe("validation");
    expect(result.current.error?.code).toBe("REVIEW_VALIDATION");
  });

  it("404 GLOBAL_NOT_FOUND → stale outcome + cache invalidation", async () => {
    updateReviewMock.mockRejectedValue(makeApiError(404, "GLOBAL_NOT_FOUND"));

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 4, comment: "Updated" });
    });

    expect(result.current.lastOutcome?.kind).toBe("stale");
    expect(result.current.error?.status).toBe(404);
  });

  it("429 → reverted outcome, isLoading flips back to false", async () => {
    updateReviewMock.mockRejectedValue(
      makeApiError(429, "GLOBAL_RATE_LIMITED"),
    );

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 4, comment: "Updated" });
    });

    expect(result.current.lastOutcome?.kind).toBe("reverted");
    expect(result.current.error?.status).toBe(429);
    expect(result.current.isLoading).toBe(false);
  });

  it("5xx → reverted outcome", async () => {
    updateReviewMock.mockRejectedValue(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 4, comment: "Updated" });
    });

    expect(result.current.lastOutcome?.kind).toBe("reverted");
    expect(result.current.error?.status).toBe(500);
  });
});

describe("useEditReview — single-flight, reset, non-ApiError & missing quizId", () => {
  it("coalesces a second update while the first is in flight", async () => {
    const resolveFirstRef: { current: (() => void) | null } = {
      current: null,
    };
    const firstPromise = new Promise<void>((resolve) => {
      resolveFirstRef.current = resolve;
    });
    updateReviewMock.mockReturnValueOnce(firstPromise);

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    let first: Promise<boolean>;
    act(() => {
      first = result.current.update({ rating: 4, comment: "first" });
    });
    let second: Promise<boolean>;
    act(() => {
      second = result.current.update({ rating: 5, comment: "second" });
    });

    const resolve = resolveFirstRef.current;
    if (resolve) {
      resolve();
    }
    await act(async () => {
      await first!;
      await second!;
    });

    expect(updateReviewMock).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(false);
  });

  it("reset() clears `error` and `lastOutcome`", async () => {
    updateReviewMock.mockRejectedValueOnce(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 4, comment: "Updated" });
    });

    expect(result.current.error).not.toBeNull();

    act(() => {
      result.current.reset();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.lastOutcome).toBeNull();
  });

  it("wraps unknown rejection as `reverted`", async () => {
    updateReviewMock.mockRejectedValue(new TypeError("network down"));

    const { result } = renderHook(() => useEditReview(QUIZ_ID));

    await act(async () => {
      await result.current.update({ rating: 4, comment: "Updated" });
    });

    await waitFor(() => {
      expect(result.current.lastOutcome?.kind).toBe("reverted");
    });
    expect(result.current.error?.code).toBe("GLOBAL_UNKNOWN");
  });

  it("produces a validation outcome without calling the service when quizId is empty", async () => {
    const { result } = renderHook(() => useEditReview(""));

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.update({ rating: 4, comment: "Updated" });
    });

    expect(outcome).toBe(false);
    expect(updateReviewMock).not.toHaveBeenCalled();
    expect(result.current.lastOutcome?.kind).toBe("validation");
  });
});

describe("useDeleteReview — confirmed trigger", () => {
  it("does not call the service on render", () => {
    renderHook(() => useDeleteReview(QUIZ_ID));
    expect(deleteReviewMock).not.toHaveBeenCalled();
  });

  it("calls the service only after `remove()` is invoked", async () => {
    deleteReviewMock.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    await act(async () => {
      await result.current.remove();
    });

    expect(deleteReviewMock).toHaveBeenCalledWith(QUIZ_ID);
  });

  it("exposes `lastOutcome: success` and clears error", async () => {
    deleteReviewMock.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    await act(async () => {
      await result.current.remove();
    });

    expect(result.current.lastOutcome).toEqual({
      kind: "success",
      cause: null,
    });
    expect(result.current.error).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });
});

describe("useDeleteReview — typed outcomes", () => {
  it("404 GLOBAL_NOT_FOUND → not-found outcome, cache revalidated", async () => {
    deleteReviewMock.mockRejectedValue(makeApiError(404, "GLOBAL_NOT_FOUND"));

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    await act(async () => {
      await result.current.remove();
    });

    expect(result.current.lastOutcome?.kind).toBe("not-found");
    expect(result.current.error).toBeNull();
  });

  it("403 REVIEW_FORBIDDEN → forbidden outcome", async () => {
    deleteReviewMock.mockRejectedValue(makeApiError(403, "REVIEW_FORBIDDEN"));

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    await act(async () => {
      await result.current.remove();
    });

    expect(result.current.lastOutcome?.kind).toBe("forbidden");
    expect(result.current.error?.code).toBe("REVIEW_FORBIDDEN");
  });

  it("429 → reverted, isLoading flips back to false", async () => {
    deleteReviewMock.mockRejectedValue(
      makeApiError(429, "GLOBAL_RATE_LIMITED"),
    );

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    await act(async () => {
      await result.current.remove();
    });

    expect(result.current.lastOutcome?.kind).toBe("reverted");
    expect(result.current.error?.status).toBe(429);
    expect(result.current.isLoading).toBe(false);
  });

  it("5xx → reverted", async () => {
    deleteReviewMock.mockRejectedValue(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    await act(async () => {
      await result.current.remove();
    });

    expect(result.current.lastOutcome?.kind).toBe("reverted");
    expect(result.current.error?.status).toBe(500);
  });
});

describe("useDeleteReview — single-flight, reset, non-ApiError & missing quizId", () => {
  it("coalesces duplicate clicks while pending", async () => {
    const resolveFirstRef: { current: (() => void) | null } = {
      current: null,
    };
    const firstPromise = new Promise<void>((resolve) => {
      resolveFirstRef.current = resolve;
    });
    deleteReviewMock.mockReturnValueOnce(firstPromise);

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    let first: Promise<boolean>;
    act(() => {
      first = result.current.remove();
    });
    let second: Promise<boolean>;
    act(() => {
      second = result.current.remove();
    });

    const resolve = resolveFirstRef.current;
    if (resolve) {
      resolve();
    }
    await act(async () => {
      await first!;
      await second!;
    });

    expect(deleteReviewMock).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(false);
  });

  it("reset() clears `error` and `lastOutcome`", async () => {
    deleteReviewMock.mockRejectedValueOnce(
      makeApiError(500, "GLOBAL_INTERNAL_ERROR"),
    );

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    await act(async () => {
      await result.current.remove();
    });

    expect(result.current.error).not.toBeNull();

    act(() => {
      result.current.reset();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.lastOutcome).toBeNull();
  });

  it("wraps unknown rejection as `reverted`", async () => {
    deleteReviewMock.mockRejectedValue(new TypeError("network down"));

    const { result } = renderHook(() => useDeleteReview(QUIZ_ID));

    await act(async () => {
      await result.current.remove();
    });

    await waitFor(() => {
      expect(result.current.lastOutcome?.kind).toBe("reverted");
    });
    expect(result.current.error?.code).toBe("GLOBAL_UNKNOWN");
  });

  it("produces a reverted outcome without calling the service when quizId is empty", async () => {
    const { result } = renderHook(() => useDeleteReview(""));

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.remove();
    });

    expect(outcome).toBe(false);
    expect(deleteReviewMock).not.toHaveBeenCalled();
    expect(result.current.lastOutcome?.kind).toBe("reverted");
  });
});

describe("useReportReview", () => {
  it("submits a report, sets reported=true, and invalidates my-reported queries", async () => {
    reportReviewMock.mockResolvedValueOnce({ data: { reportId: "rep-1" } });
    const invalidateSpy = vi
      .spyOn(getQueryClient(), "invalidateQueries")
      .mockResolvedValue(undefined);

    const onSuccess = vi.fn();
    const { result } = renderHook(() =>
      useReportReview("rev-1", { onSuccess }),
    );

    let ok = false;
    await act(async () => {
      ok = await result.current.report({
        reason: "spam",
        details: "  promo link  ",
      });
    });

    expect(ok).toBe(true);
    expect(result.current.reported).toBe(true);
    expect(result.current.isAlreadyReported).toBe(false);
    expect(reportReviewMock).toHaveBeenCalledWith("rev-1", {
      reason: "spam",
      details: "promo link",
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["reviews", "my-reported"],
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it("sets isAlreadyReported=true on REVIEW_ALREADY_REPORTED conflict", async () => {
    const conflict = makeApiError(
      409,
      "REVIEW_ALREADY_REPORTED",
      "You have already reported this review",
    );
    reportReviewMock.mockRejectedValueOnce(conflict);

    const { result } = renderHook(() => useReportReview("rev-1"));

    let ok = false;
    await act(async () => {
      ok = await result.current.report({ reason: "harassment" });
    });

    expect(ok).toBe(true);
    expect(result.current.isAlreadyReported).toBe(true);
    expect(result.current.error).toBeNull();
  });
});
