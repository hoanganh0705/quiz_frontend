import { describe, expect, it } from "vitest";

import {
  initialQuizVersionFormSchema,
  quizCreateFormSchema,
  reviewFormSchema,
} from "../index";

describe("lib/forms/presets", () => {
  describe("initialQuizVersionFormSchema", () => {
    it("accepts a valid sample", () => {
      const result = initialQuizVersionFormSchema.safeParse({
        difficulty: "medium",
        durationMs: 600_000,
        passingScorePercent: 70,
        rewardXp: 100,
      });
      expect(result.success).toBe(true);
    });

    it("rejects durationMs < 1", () => {
      const result = initialQuizVersionFormSchema.safeParse({
        difficulty: "medium",
        durationMs: 0,
        passingScorePercent: 70,
        rewardXp: 100,
      });
      expect(result.success).toBe(false);
    });

    it("rejects passingScorePercent > 100", () => {
      const result = initialQuizVersionFormSchema.safeParse({
        difficulty: "medium",
        durationMs: 600_000,
        passingScorePercent: 150,
        rewardXp: 100,
      });
      expect(result.success).toBe(false);
    });

    it("rejects unknown difficulty values", () => {
      const result = initialQuizVersionFormSchema.safeParse({
        difficulty: "extreme",
        durationMs: 600_000,
        passingScorePercent: 70,
        rewardXp: 100,
      });
      expect(result.success).toBe(false);
    });
  });

  describe("quizCreateFormSchema", () => {
    const validSample = {
      title: "World History 102",
      description: "A thorough tour of post-war history.",
      slug: "world-history-102",
      requirements: null,
      imageUrl: null,
      isFeatured: false,
      isHidden: false,
      categoryId: null,
      tagSlugs: ["world-history", "20th-century"],
      initialVersion: {
        difficulty: "medium",
        durationMs: 600_000,
        passingScorePercent: 70,
        rewardXp: 100,
      },
      acknowledgements: true,
    };

    it("accepts a valid sample", () => {
      const result = quizCreateFormSchema.safeParse(validSample);
      expect(result.success).toBe(true);
    });

    it("rejects over-length titles", () => {
      const result = quizCreateFormSchema.safeParse({
        ...validSample,
        title: "x".repeat(256),
      });
      expect(result.success).toBe(false);
    });

    it("rejects bad slug patterns", () => {
      const result = quizCreateFormSchema.safeParse({
        ...validSample,
        slug: "NOT-A-SLUG",
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing initialVersion", () => {
      const { initialVersion, ...rest } = validSample;
      void initialVersion;
      const result = quizCreateFormSchema.safeParse(rest);
      expect(result.success).toBe(false);
    });

    it("structural: initialVersion shape matches initialQuizVersionFormSchema.shape", () => {
      const presetShape = quizCreateFormSchema.shape.initialVersion.shape;
      const subShape = initialQuizVersionFormSchema.shape;
      expect(Object.keys(presetShape).sort()).toEqual(
        Object.keys(subShape).sort(),
      );
    });

    it("rejects more than 10 tag slugs", () => {
      const result = quizCreateFormSchema.safeParse({
        ...validSample,
        tagSlugs: Array.from({ length: 11 }, (_, i) => `tag-${i}`),
      });
      expect(result.success).toBe(false);
    });
  });

  describe("reviewFormSchema", () => {
    it("accepts a 5-star review with a non-empty comment", () => {
      const result = reviewFormSchema.safeParse({
        rating: 5,
        comment: "Great quiz!",
      });
      expect(result.success).toBe(true);
    });

    it("rejects rating > 5", () => {
      const result = reviewFormSchema.safeParse({
        rating: 6,
        comment: "ok",
      });
      expect(result.success).toBe(false);
    });

    it("rejects rating < 1", () => {
      const result = reviewFormSchema.safeParse({
        rating: 0,
        comment: "ok",
      });
      expect(result.success).toBe(false);
    });

    it("rejects empty comments", () => {
      const result = reviewFormSchema.safeParse({
        rating: 4,
        comment: "",
      });
      expect(result.success).toBe(false);
    });

    it("rejects 2001-character comments", () => {
      const result = reviewFormSchema.safeParse({
        rating: 4,
        comment: "x".repeat(2001),
      });
      expect(result.success).toBe(false);
    });
  });
});
