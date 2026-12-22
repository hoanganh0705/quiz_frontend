import { describe, expect, it } from "vitest";

import {
  parseQuizFilterUrl,
  serializeQuizFilterUrl,
} from "@/features/quizzes/types/quiz-filter-params";

describe("parseQuizFilterUrl — empty input", () => {
  it("returns an empty state when no params are present", () => {
    expect(parseQuizFilterUrl(new URLSearchParams(""))).toEqual({});
  });
});

describe("serializeQuizFilterUrl — empty state", () => {
  it("returns an empty URLSearchParams when state is empty", () => {
    expect(serializeQuizFilterUrl({}).toString()).toBe("");
  });
});

describe("round-trip identity", () => {
  it("parse ∘ serialize is the identity for a full state", () => {
    const original = {
      categoryId: "0192f4d8-0000-7000-8000-000000000abc",
      sort: "popular" as const,
      difficulty: "easy" as const,
    };
    const url = serializeQuizFilterUrl(original);
    const parsed = parseQuizFilterUrl(url);
    expect(parsed).toEqual(original);
  });

  it("round-trips a single-field state", () => {
    expect(
      parseQuizFilterUrl(serializeQuizFilterUrl({ sort: "top_rated" })),
    ).toEqual({
      sort: "top_rated",
    });
  });
});

describe("parseQuizFilterUrl — unknown-value coercion", () => {
  it('coerces unknown sort values to "newest"', () => {
    const state = parseQuizFilterUrl(new URLSearchParams("sort=foo"));
    expect(state.sort).toBe("newest");
  });

  it("coerces unknown difficulty values to undefined", () => {
    const state = parseQuizFilterUrl(new URLSearchParams("difficulty=foo"));
    expect(state.difficulty).toBeUndefined();
  });

  it("ignores legacy tag filter parameters", () => {
    expect(parseQuizFilterUrl(new URLSearchParams("tags=science"))).toEqual(
      {},
    );
  });

  it("preserves the empty-string case as no difficulty", () => {
    const state = parseQuizFilterUrl(new URLSearchParams("difficulty="));
    expect(state.difficulty).toBeUndefined();
  });
});

describe("serializeQuizFilterUrl — minimal URL", () => {
  it("omits empty fields", () => {
    const url = serializeQuizFilterUrl({ sort: "newest" });
    expect(url.toString()).toBe("sort=newest");
  });

});
