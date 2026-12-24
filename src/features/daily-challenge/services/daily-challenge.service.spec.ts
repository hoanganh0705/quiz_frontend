import { describe, expect, it, vi } from "vitest";

import { getDailyChallengeHistoryPage } from "./daily-challenge.service";

const { dailyChallengeControllerGetHistoryMock } = vi.hoisted(() => ({
  dailyChallengeControllerGetHistoryMock: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  ApiError: {
    fromInput: (input: unknown) => input,
  },
  isApiError: () => false,
}));

vi.mock("@/lib/api/generated/hooks/daily-challenge/daily-challenge", () => ({
  dailyChallengeControllerGetHistory: dailyChallengeControllerGetHistoryMock,
}));

describe("getDailyChallengeHistoryPage", () => {
  it("maps response.data items and response.meta.pagination directly", async () => {
    dailyChallengeControllerGetHistoryMock.mockResolvedValueOnce({
      data: [
        {
          date: "2026-08-09",
          quizId: "660e8400-e29b-71d4-a716-446655440000",
          quizTitle: "JavaScript Fundamentals",
          slug: "javascript-fundamentals",
          difficulty: "medium",
          score: 92.5,
          rank: 7,
        },
      ],
      meta: {
        timestamp: "2026-08-10T00:00:00.000Z",
        pagination: {
          kind: "cursor",
          limit: 5,
          hasNextPage: true,
          nextCursor: "cursor-abc",
        },
      },
    });

    const result = await getDailyChallengeHistoryPage({ limit: 5 });

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;

    expect(result.data.items).toHaveLength(1);
    expect(result.data.items[0]).toMatchObject({
      date: "2026-08-09",
      quizTitle: "JavaScript Fundamentals",
      slug: "javascript-fundamentals",
      score: 92.5,
      rank: 7,
      isTopTen: true,
    });
    expect(result.data.hasNextPage).toBe(true);
    expect(result.data.nextCursor).toBe("cursor-abc");
    expect(result.data.limit).toBe(5);
  });
});
