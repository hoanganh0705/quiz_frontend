import { describe, expect, it, vi } from "vitest";

import { appendUniqueById } from "./append-unique-by-id";
import { collectAllCursorPages } from "./collect-cursor-pages";
import {
  assertPageShape,
  isAnyCursorLikePage,
  isCursorPage,
  isOffsetPage,
} from "./is-cursor-page";
import { projectWithId } from "./project-with-id";

import type { ProjectWithId } from "./project-with-id";

describe("isCursorPage — strict guard", () => {
  it("accepts a well-formed cursor page", () => {
    const page = {
      items: [{ id: "a" }, { id: "b" }],
      nextCursor: "cursor-1",
      hasNextPage: true,
      limit: 20,
    };
    expect(isCursorPage(page)).toBe(true);
  });

  it("accepts a cursor page with null nextCursor", () => {
    const page = {
      items: [],
      nextCursor: null,
      hasNextPage: false,
      limit: 20,
    };
    expect(isCursorPage(page)).toBe(true);
  });

  it("rejects null", () => {
    expect(isCursorPage(null)).toBe(false);
  });

  it("rejects primitives", () => {
    expect(isCursorPage(42)).toBe(false);
    expect(isCursorPage("hello")).toBe(false);
    expect(isCursorPage(true)).toBe(false);
  });

  it("rejects an object with a non-array items", () => {
    const page = {
      items: "not-an-array",
      nextCursor: "x",
      hasNextPage: true,
      limit: 20,
    };
    expect(isCursorPage(page)).toBe(false);
  });

  it("rejects an object with a non-string non-null nextCursor", () => {
    const page = {
      items: [],
      nextCursor: 42,
      hasNextPage: true,
      limit: 20,
    };
    expect(isCursorPage(page)).toBe(false);
  });

  it("rejects an object with a non-boolean hasNextPage", () => {
    const page = {
      items: [],
      nextCursor: "x",
      hasNextPage: "yes",
      limit: 20,
    };
    expect(isCursorPage(page)).toBe(false);
  });

  it("rejects an object with a non-finite limit", () => {
    const page = {
      items: [],
      nextCursor: "x",
      hasNextPage: true,
      limit: NaN,
    };
    expect(isCursorPage(page)).toBe(false);
  });

  it("rejects an object with a negative limit", () => {
    const page = {
      items: [],
      nextCursor: "x",
      hasNextPage: true,
      limit: -1,
    };
    expect(isCursorPage(page)).toBe(false);
  });

  it("rejects an axios interceptor wrapper that happens to carry a nextCursor", () => {
    const wrapper = {
      data: { items: [], nextCursor: "x", hasNextPage: true, limit: 20 },
      meta: { requestId: "req-1" },
    };
    expect(isCursorPage(wrapper)).toBe(false);
  });
});

describe("isOffsetPage — strict guard", () => {
  it("accepts a well-formed offset page", () => {
    const page = {
      items: [{ id: "a" }],
      page: 2,
      total: 100,
      hasMore: true,
      limit: 20,
    };
    expect(isOffsetPage(page)).toBe(true);
  });

  it("rejects an object with a non-integer page", () => {
    const page = {
      items: [],
      page: 1.5,
      total: 0,
      hasMore: false,
      limit: 20,
    };
    expect(isOffsetPage(page)).toBe(false);
  });

  it("rejects an object with a zero page (1-indexed)", () => {
    const page = {
      items: [],
      page: 0,
      total: 0,
      hasMore: false,
      limit: 20,
    };
    expect(isOffsetPage(page)).toBe(false);
  });

  it("rejects an object with a negative total", () => {
    const page = {
      items: [],
      page: 1,
      total: -1,
      hasMore: false,
      limit: 20,
    };
    expect(isOffsetPage(page)).toBe(false);
  });

  it("rejects an object with a non-boolean hasMore", () => {
    const page = {
      items: [],
      page: 1,
      total: 0,
      hasMore: "yes",
      limit: 20,
    };
    expect(isOffsetPage(page)).toBe(false);
  });
});

describe("isAnyCursorLikePage", () => {
  it("accepts a cursor page", () => {
    expect(
      isAnyCursorLikePage({
        items: [],
        nextCursor: "x",
        hasNextPage: true,
        limit: 20,
      }),
    ).toBe(true);
  });

  it("accepts an offset page", () => {
    expect(
      isAnyCursorLikePage({
        items: [],
        page: 1,
        total: 0,
        hasMore: false,
        limit: 20,
      }),
    ).toBe(true);
  });

  it("rejects neither", () => {
    expect(isAnyCursorLikePage({ items: [], foo: "bar" })).toBe(false);
    expect(isAnyCursorLikePage(null)).toBe(false);
    expect(isAnyCursorLikePage(42)).toBe(false);
  });
});

describe("assertPageShape", () => {
  it("returns a cursor page when paginationKind=cursor", () => {
    const page = {
      items: [{ id: "a" }],
      nextCursor: "x",
      hasNextPage: true,
      limit: 20,
    };
    expect(assertPageShape(page, "cursor")).toBe(page);
  });

  it("returns an offset page when paginationKind=offset", () => {
    const page = {
      items: [{ id: "a" }],
      page: 1,
      total: 1,
      hasMore: false,
      limit: 20,
    };
    expect(assertPageShape(page, "offset")).toBe(page);
  });

  it("throws a descriptive TypeError on a mismatched shape", () => {
    expect(() => assertPageShape({ foo: "bar" }, "cursor")).toThrow(
      /\[useCursorPaginated\]/,
    );
  });

  it("throws on null", () => {
    expect(() => assertPageShape(null, "cursor")).toThrow(
      /\[useCursorPaginated\]/,
    );
  });
});

type AppendItem = { id: string; extra?: number };

describe("appendUniqueById", () => {
  it("case a: next is fully new — output is prev + next in order", () => {
    const prev: AppendItem[] = [{ id: "a" }];
    const next: AppendItem[] = [{ id: "b" }, { id: "c" }];
    const out = appendUniqueById(prev, next);
    expect(out).toEqual([{ id: "a" }, { id: "b" }, { id: "c" }]);
  });

  it("case b: next has partial overlap — overlapping items are dropped", () => {
    const prev: AppendItem[] = [{ id: "a" }, { id: "b" }];
    const next: AppendItem[] = [{ id: "b" }, { id: "c" }];
    const out = appendUniqueById(prev, next);
    expect(out).toEqual([{ id: "a" }, { id: "b" }, { id: "c" }]);
  });

  it("case c: next is fully overlapping — output equals prev", () => {
    const prev: AppendItem[] = [{ id: "a" }, { id: "b" }];
    const next: AppendItem[] = [{ id: "a" }, { id: "b" }];
    const out = appendUniqueById(prev, next);
    expect(out).toEqual([{ id: "a" }, { id: "b" }]);
  });

  it("case d: next has internal duplicates — only the first occurrence is kept", () => {
    const prev: AppendItem[] = [];
    const next: AppendItem[] = [
      { id: "a", extra: 1 },
      { id: "a", extra: 2 },
      { id: "b", extra: 3 },
    ];
    const out = appendUniqueById(prev, next);
    expect(out).toEqual([
      { id: "a", extra: 1 },
      { id: "b", extra: 3 },
    ]);
  });

  it("case e: both inputs empty — output is []", () => {
    const out = appendUniqueById<AppendItem>([], []);
    expect(out).toEqual([]);
  });

  it("case f: inputs are not mutated", () => {
    const prev: AppendItem[] = [{ id: "a" }];
    const next: AppendItem[] = [{ id: "b" }, { id: "a" }];
    const prevSnapshot = JSON.stringify(prev);
    const nextSnapshot = JSON.stringify(next);

    const out = appendUniqueById(prev, next);

    out.push({ id: "c" });
    out.length = 0;

    expect(JSON.stringify(prev)).toBe(prevSnapshot);
    expect(JSON.stringify(next)).toBe(nextSnapshot);

    expect(out).not.toBe(prev);
    expect(out).not.toBe(next);
  });
});

describe("collectAllCursorPages", () => {
  it("walks cursor pages until hasNextPage is false and deduplicates by id", async () => {
    const fetchPage = vi
      .fn()
      .mockResolvedValueOnce({
        data: [
          { id: "c-1", name: "Alpha" },
          { id: "c-2", name: "Beta" },
        ],
        meta: {
          pagination: {
            nextCursor: "cursor-2",
            hasNextPage: true,
          },
        },
      })
      .mockResolvedValueOnce({
        data: [
          { id: "c-2", name: "Beta (duplicate)" },
          { id: "c-101", name: "Omega" },
        ],
        meta: {
          pagination: {
            nextCursor: null,
            hasNextPage: false,
          },
        },
      });

    const items = await collectAllCursorPages<{ id: string; name: string }>(
      fetchPage,
      {
        getId: (item) => item.id,
      },
    );

    expect(fetchPage).toHaveBeenNthCalledWith(1, undefined);
    expect(fetchPage).toHaveBeenNthCalledWith(2, "cursor-2");
    expect(items).toEqual([
      { id: "c-1", name: "Alpha" },
      { id: "c-2", name: "Beta" },
      { id: "c-101", name: "Omega" },
    ]);
  });
});

describe("ProjectWithId<T, Alias>", () => {
  it("aliases a non-id field as id for use with appendUniqueById", () => {
    type UserDto = { userId: string; username: string };
    type Projected = ProjectWithId<UserDto, "userId">;
    const arr: Projected[] = [
      { id: "a", userId: "a", username: "alice" },
      { id: "b", userId: "b", username: "bob" },
    ];
    const seen = new Set(arr.map((item) => item.id));
    expect(seen.size).toBe(2);
  });

  it("is a no-op when the type already has an id field", () => {
    type Item = { id: string; name: string };
    type Projected = ProjectWithId<Item>;
    const a: Projected = { id: "x", name: "X" };
    expect(a.id).toBe("x");
  });
});

describe("projectWithId(items, alias) — runtime mirror", () => {
  interface QuizDto {
    quizId: string;
    title: string;
  }

  it("projects each item's alias onto `id`", () => {
    const items: QuizDto[] = [
      { quizId: "q1", title: "first" },
      { quizId: "q2", title: "second" },
    ];
    const projected = projectWithId(items, "quizId");
    expect(projected).toEqual([
      { quizId: "q1", title: "first", id: "q1" },
      { quizId: "q2", title: "second", id: "q2" },
    ]);
  });

  it("preserves the original alias field", () => {
    const items: QuizDto[] = [{ quizId: "q1", title: "first" }];
    const projected = projectWithId(items, "quizId");
    expect(projected[0]?.quizId).toBe("q1");
    expect(projected[0]?.id).toBe("q1");
  });

  it("returns a new array — inputs are immutable", () => {
    const items: QuizDto[] = [{ quizId: "q1", title: "first" }];
    const projected = projectWithId(items, "quizId");
    expect(projected).not.toBe(items);
    expect(projected[0]).not.toBe(items[0]);
    expect(items[0]).toEqual({ quizId: "q1", title: "first" });
  });

  it("returns an empty array when given an empty array", () => {
    const projected = projectWithId([] as QuizDto[], "quizId");
    expect(projected).toEqual([]);
  });

  it("works with appendUniqueById-style dedup", () => {
    const items: QuizDto[] = [
      { quizId: "q1", title: "first" },
      { quizId: "q1", title: "first (dup)" },
      { quizId: "q2", title: "second" },
    ];
    const projected = projectWithId(items, "quizId");
    const seen = new Set(projected.map((p) => p.id));
    expect(seen.size).toBe(2);
  });
});
