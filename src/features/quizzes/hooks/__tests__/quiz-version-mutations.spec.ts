import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { useCreateVersion } from "@/features/quizzes/hooks/useCreateVersion";
import { usePublishVersion } from "@/features/quizzes/hooks/usePublishVersion";
import { useUpdateVersion } from "@/features/quizzes/hooks/useUpdateVersion";
import { QUIZ_KEYS } from "@/features/quizzes/query-keys";

const mockCreateQuizVersion = vi.fn();
const mockPublishQuizVersion = vi.fn();
const mockUpdateQuizVersion = vi.fn();

vi.mock("@/features/quizzes/services/quizzes.service", () => ({
  createQuizVersion: (...args: unknown[]) => mockCreateQuizVersion(...args),
  publishQuizVersion: (...args: unknown[]) => mockPublishQuizVersion(...args),
  updateQuizVersion: (...args: unknown[]) => mockUpdateQuizVersion(...args),
}));

function makeVersionSummary(
  versionId: string,
  status: "draft" | "published" = "draft",
) {
  return {
    quizVersionId: versionId,
    quizId: "quiz-123",
    versionNumber: 1,
    status,
    difficulty: "medium" as const,
    durationMs: 300_000,
    passingScorePercent: 70,
    rewardXp: 100,
    questions: undefined,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function makeApiError(
  status: number,
  code: string = `TEST_ERROR_${status}`,
): ApiError {
  return new ApiError({
    isAxiosError: true,
    response: {
      status,
      data: {
        type: "about:blank",
        title: `Error ${status}`,
        status,
        extensions: { code },
      },
    },
    config: undefined,
  } as unknown as Parameters<typeof ApiError.fromAxios>[0]);
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useCreateVersion", () => {
  const quizId = "quiz-123";

  it("creates version successfully", async () => {
    const mockVersion = makeVersionSummary("new-version-123");

    let resolveCreate!: (value: { data: typeof mockVersion }) => void;
    const pendingCreate = new Promise<{ data: typeof mockVersion }>(
      (resolve) => {
        resolveCreate = resolve;
      },
    );
    mockCreateQuizVersion.mockReturnValueOnce(pendingCreate);

    const onSuccess = vi.fn();
    const { result } = renderHook(() => useCreateVersion({ onSuccess }));

    const createPromise = result.current.createVersion(quizId, {
      difficulty: "medium",
      durationMs: 300_000,
      passingScorePercent: 70,
      rewardXp: 100,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
    });

    resolveCreate({ data: mockVersion });
    await createPromise;

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(onSuccess).toHaveBeenCalledWith(mockVersion);
  });

  it("surfaces GLOBAL_RATE_LIMITED error", async () => {
    const error = makeApiError(429, "GLOBAL_RATE_LIMITED");

    mockCreateQuizVersion.mockRejectedValue(error);

    const onError = vi.fn();
    const { result } = renderHook(() => useCreateVersion({ onError }));

    let caughtError: ApiError | undefined;

    await act(async () => {
      try {
        await result.current.createVersion(quizId, {
          difficulty: "medium",
          durationMs: 300_000,
          passingScorePercent: 70,
          rewardXp: 100,
        });
      } catch (e) {
        caughtError = e as ApiError;
      }
    });

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    expect(result.current.error).toEqual(error);
    expect(onError).toHaveBeenCalledWith(error);
    expect(caughtError?.code).toBe("GLOBAL_RATE_LIMITED");
  });

  it("surfaces 5xx server error", async () => {
    const error = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
    mockCreateQuizVersion.mockRejectedValueOnce(error);

    const { result } = renderHook(() => useCreateVersion({}));

    await act(async () => {
      try {
        await result.current.createVersion(quizId, {
          difficulty: "medium",
          durationMs: 300_000,
          passingScorePercent: 70,
          rewardXp: 100,
        });
      } catch {
        // Expected
      }
    });

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    expect(result.current.error?.status).toBe(500);
    expect(result.current.error?.code).toBe("GLOBAL_INTERNAL_ERROR");
  });

  it("prevents concurrent submissions (single-flight)", async () => {
    const mockVersion = makeVersionSummary("new-version-123");

    mockCreateQuizVersion.mockResolvedValueOnce({ data: mockVersion });

    const { result } = renderHook(() => useCreateVersion({}));

    const promise1 = result.current.createVersion(quizId, {
      difficulty: "hard",
      durationMs: 300_000,
      passingScorePercent: 70,
      rewardXp: 100,
    });
    const promise2 = result.current.createVersion(quizId, {
      difficulty: "easy",
      durationMs: 300_000,
      passingScorePercent: 70,
      rewardXp: 100,
    });

    await Promise.all([promise1, promise2]);

    expect(mockCreateQuizVersion).toHaveBeenCalledTimes(1);
  });

  it("resetError clears the current error", async () => {
    const error = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
    mockCreateQuizVersion.mockRejectedValueOnce(error);

    const { result } = renderHook(() => useCreateVersion({}));

    try {
      await result.current.createVersion(quizId, {
        difficulty: "medium",
        durationMs: 300_000,
        passingScorePercent: 70,
        rewardXp: 100,
      });
    } catch {
      // Expected
    }

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    act(() => {
      result.current.resetError();
    });

    expect(result.current.error).toBeNull();
  });
});

describe("useUpdateVersion", () => {
  const quizId = "quiz-123";
  const versionId = "version-123";

  it("updates version successfully", async () => {
    const mockVersion = makeVersionSummary(versionId);

    let resolveUpdate!: (value: { data: typeof mockVersion }) => void;
    const pendingUpdate = new Promise<{ data: typeof mockVersion }>(
      (resolve) => {
        resolveUpdate = resolve;
      },
    );
    mockUpdateQuizVersion.mockReturnValueOnce(pendingUpdate);

    const onSuccess = vi.fn();
    const { result } = renderHook(() => useUpdateVersion({ onSuccess }));

    const updatePromise = result.current.updateVersion(quizId, versionId, {
      difficulty: "hard",
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
    });

    resolveUpdate({ data: mockVersion });
    await updatePromise;

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(onSuccess).toHaveBeenCalledWith(mockVersion);
  });

  it("surfaces QUIZ_VERSION_IMMUTABLE error", async () => {
    const error = makeApiError(409, "QUIZ_VERSION_IMMUTABLE");
    mockUpdateQuizVersion.mockRejectedValueOnce(error);

    const onError = vi.fn();
    const { result } = renderHook(() => useUpdateVersion({ onError }));

    let caughtError: ApiError | undefined;

    await act(async () => {
      try {
        await result.current.updateVersion(quizId, versionId, {
          difficulty: "hard",
        });
      } catch (e) {
        caughtError = e as ApiError;
      }
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toEqual(error);
    expect(onError).toHaveBeenCalledWith(error);
    expect(caughtError?.code).toBe("QUIZ_VERSION_IMMUTABLE");
  });

  it("surfaces QUIZ_SLUG_CONFLICT error", async () => {
    const error = makeApiError(409, "QUIZ_SLUG_CONFLICT");
    mockUpdateQuizVersion.mockRejectedValueOnce(error);

    const onError = vi.fn();
    const { result } = renderHook(() => useUpdateVersion({ onError }));

    let caughtError: ApiError | undefined;
    await act(async () => {
      try {
        await result.current.updateVersion(quizId, versionId, {
          durationMs: 400_000,
        });
      } catch (e) {
        caughtError = e as ApiError;
      }
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toEqual(error);
    expect(caughtError?.code).toBe("QUIZ_SLUG_CONFLICT");
  });

  it("surfaces GLOBAL_RATE_LIMITED error", async () => {
    const error = makeApiError(429, "GLOBAL_RATE_LIMITED");

    mockUpdateQuizVersion.mockRejectedValue(error);

    const { result } = renderHook(() => useUpdateVersion({}));

    await act(async () => {
      try {
        await result.current.updateVersion(quizId, versionId, {
          difficulty: "hard",
        });
      } catch {
        // Expected
      }
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error?.code).toBe("GLOBAL_RATE_LIMITED");
  });

  it("surfaces 5xx server error", async () => {
    const error = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
    mockUpdateQuizVersion.mockRejectedValueOnce(error);

    const { result } = renderHook(() => useUpdateVersion({}));

    await act(async () => {
      try {
        await result.current.updateVersion(quizId, versionId, {
          difficulty: "hard",
        });
      } catch {
        // Expected
      }
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error?.status).toBe(500);
  });

  it("prevents concurrent submissions (single-flight)", async () => {
    const mockVersion = makeVersionSummary(versionId);

    mockUpdateQuizVersion.mockResolvedValueOnce({ data: mockVersion });

    const { result } = renderHook(() => useUpdateVersion({}));

    const promise1 = result.current.updateVersion(quizId, versionId, {
      difficulty: "hard",
    });
    const promise2 = result.current.updateVersion(quizId, versionId, {
      difficulty: "easy",
    });

    await Promise.all([promise1, promise2]);

    expect(mockUpdateQuizVersion).toHaveBeenCalledTimes(1);
  });

  it("resetError clears the current error", async () => {
    const error = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
    mockUpdateQuizVersion.mockRejectedValueOnce(error);

    const { result } = renderHook(() => useUpdateVersion({}));

    await act(async () => {
      try {
        await result.current.updateVersion(quizId, versionId, {
          difficulty: "hard",
        });
      } catch {
        // Expected
      }
    });

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    act(() => {
      result.current.resetError();
    });

    expect(result.current.error).toBeNull();
  });
});

describe("usePublishVersion", () => {
  const quizId = "quiz-123";
  const versionId = "version-123";

  it("publishes version successfully and invalidates related quiz caches", async () => {
    const mockPublished = makeVersionSummary(versionId, "published");
    const queryClient = getQueryClient();
    const invalidateSpy = vi
      .spyOn(queryClient, "invalidateQueries")
      .mockResolvedValue(undefined);

    let resolvePublish!: (value: { data: typeof mockPublished }) => void;
    const pendingPublish = new Promise<{ data: typeof mockPublished }>(
      (resolve) => {
        resolvePublish = resolve;
      },
    );
    mockPublishQuizVersion.mockReturnValueOnce(pendingPublish);

    const onSuccess = vi.fn();
    const { result } = renderHook(() => usePublishVersion({ onSuccess }));

    let returnedVersion: Awaited<
      ReturnType<typeof result.current.publishVersion>
    > = null;
    const publishPromise = result.current
      .publishVersion(quizId, versionId)
      .then((res) => {
        returnedVersion = res;
      });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
    });

    resolvePublish({ data: mockPublished });
    await publishPromise;

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockPublishQuizVersion).toHaveBeenCalledWith(quizId, versionId);
    expect(returnedVersion).toEqual(mockPublished);
    expect(result.current.error).toBeNull();
    expect(onSuccess).toHaveBeenCalledWith(mockPublished);

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: QUIZ_KEYS.versions(quizId),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: QUIZ_KEYS.version(quizId, versionId),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: QUIZ_KEYS.author(quizId),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: QUIZ_KEYS.mineAll(),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: QUIZ_KEYS.detail(quizId),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: QUIZ_KEYS.aggregate(quizId),
    });
    expect(invalidateSpy).toHaveBeenCalledTimes(6);
  });

  it("surfaces QUIZ_INSUFFICIENT_QUESTIONS error without invalidating caches", async () => {
    const error = makeApiError(422, "QUIZ_INSUFFICIENT_QUESTIONS");
    const invalidateSpy = vi
      .spyOn(getQueryClient(), "invalidateQueries")
      .mockResolvedValue(undefined);
    mockPublishQuizVersion.mockRejectedValueOnce(error);

    const onError = vi.fn();
    const { result } = renderHook(() => usePublishVersion({ onError }));

    let caughtError: ApiError | undefined;
    await act(async () => {
      try {
        await result.current.publishVersion(quizId, versionId);
      } catch (e) {
        caughtError = e as ApiError;
      }
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toEqual(error);
    expect(onError).toHaveBeenCalledWith(error);
    expect(caughtError?.code).toBe("QUIZ_INSUFFICIENT_QUESTIONS");
    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it("surfaces QUIZ_VERSION_IMMUTABLE error", async () => {
    const error = makeApiError(409, "QUIZ_VERSION_IMMUTABLE");
    mockPublishQuizVersion.mockRejectedValueOnce(error);

    const onError = vi.fn();
    const { result } = renderHook(() => usePublishVersion({ onError }));

    let caughtError: ApiError | undefined;
    await act(async () => {
      try {
        await result.current.publishVersion(quizId, versionId);
      } catch (e) {
        caughtError = e as ApiError;
      }
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toEqual(error);
    expect(onError).toHaveBeenCalledWith(error);
    expect(caughtError?.code).toBe("QUIZ_VERSION_IMMUTABLE");
  });

  it("surfaces 5xx server error", async () => {
    const error = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
    mockPublishQuizVersion.mockRejectedValueOnce(error);

    const { result } = renderHook(() => usePublishVersion({}));

    await act(async () => {
      try {
        await result.current.publishVersion(quizId, versionId);
      } catch {
        // Expected
      }
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error?.status).toBe(500);
    expect(result.current.error?.code).toBe("GLOBAL_INTERNAL_ERROR");
  });

  it("prevents concurrent submissions (single-flight)", async () => {
    const mockPublished = makeVersionSummary(versionId, "published");
    let resolvePublish!: (value: { data: typeof mockPublished }) => void;
    const pendingPublish = new Promise<{ data: typeof mockPublished }>(
      (resolve) => {
        resolvePublish = resolve;
      },
    );
    mockPublishQuizVersion.mockReturnValueOnce(pendingPublish);

    const { result } = renderHook(() => usePublishVersion({}));

    const promise1 = result.current.publishVersion(quizId, versionId);
    const promise2 = result.current.publishVersion(quizId, versionId);

    resolvePublish({ data: mockPublished });
    const [res1, res2] = await Promise.all([promise1, promise2]);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockPublishQuizVersion).toHaveBeenCalledTimes(1);
    expect(res1).toEqual(mockPublished);
    expect(res2).toEqual(mockPublished);
  });

  it("resetError clears the current error", async () => {
    const error = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
    mockPublishQuizVersion.mockRejectedValueOnce(error);

    const { result } = renderHook(() => usePublishVersion({}));

    await act(async () => {
      try {
        await result.current.publishVersion(quizId, versionId);
      } catch {
        // Expected
      }
    });

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    act(() => {
      result.current.resetError();
    });

    expect(result.current.error).toBeNull();
  });
});
