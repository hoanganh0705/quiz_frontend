import { z } from "zod";

import { CreateInitialQuizVersionDtoDifficulty } from "@/lib/api/generated/schemas/createInitialQuizVersionDtoDifficulty";
import { SLUG_REGEX, tagSlugSchema } from "@/lib/forms/regex";
import {
  STORAGE_PUBLIC_ID_INVALID_MESSAGE,
  STORAGE_PUBLIC_ID_TAIL_PATTERN,
} from "@/lib/storage/public-id-pattern";

export const initialQuizVersionFormSchema = z.object({
  difficulty: z.nativeEnum(CreateInitialQuizVersionDtoDifficulty),
  durationMs: z
    .number({ error: "Duration must be a positive number." })
    .int("Duration must be a whole number of milliseconds.")
    .min(1, "Duration must be at least 1 ms."),
  passingScorePercent: z
    .number({
      error: "Passing score must be a number between 0 and 100.",
    })
    .int("Passing score must be a whole percentage.")
    .min(0, "Passing score cannot be negative.")
    .max(100, "Passing score cannot exceed 100."),
  rewardXp: z
    .number({ error: "Reward XP must be a non-negative number." })
    .int("Reward XP must be a whole number.")
    .min(0, "Reward XP cannot be negative."),
});

// Source: CreateQuizDto
export const quizCreateFormSchema = z.object({
  title: z
    .string({ error: "Title is required." })
    .min(1, "Title cannot be empty.")
    .max(120, "Title cannot exceed 120 characters."),
  description: z
    .string()
    .max(2000, "Description cannot exceed 2000 characters.")
    .nullable()
    .optional(),
  slug: z
    .string()
    .max(120, "Slug cannot exceed 120 characters.")
    .regex(SLUG_REGEX, {
      message:
        "Slug must be lowercase alphanumeric with optional hyphens (e.g. `world-history`).",
    })
    .nullable()
    .optional(),
  requirements: z
    .string()
    .max(5000, "Requirements cannot exceed 5000 characters.")
    .nullable()
    .optional(),
  imagePublicId: z
    .string()
    .regex(STORAGE_PUBLIC_ID_TAIL_PATTERN, STORAGE_PUBLIC_ID_INVALID_MESSAGE)
    .or(z.literal(""))
    .nullable()
    .optional(),
  isFeatured: z.boolean().nullable().optional(),
  isHidden: z.boolean().nullable().optional(),
  categoryId: z.string().uuid().nullable().optional(),

  tagSlugs: z
    .array(tagSlugSchema)
    .max(10, "At most 10 tags per quiz.")
    .default([]),
  initialVersion: initialQuizVersionFormSchema,

  acknowledgements: z.boolean().default(false).optional(),
});

// Source: CreateReviewDto
export const reviewFormSchema = z.object({
  rating: z
    .number({ error: "Rating must be a number from 1 to 5." })
    .int("Rating must be a whole number of stars.")
    .min(1, "Rating must be at least 1 star.")
    .max(5, "Rating cannot exceed 5 stars."),
  comment: z
    .string({ error: "Review text is required." })
    .trim()
    .min(1, "Review text cannot be empty.")
    .max(2000, "Review cannot exceed 2000 characters."),
  idempotencyKey: z.string().min(1).max(120).optional(),
});

export type InitialQuizVersionFormValues = z.infer<
  typeof initialQuizVersionFormSchema
>;
export type QuizCreateFormValues = z.infer<typeof quizCreateFormSchema>;
export type ReviewFormValues = z.infer<typeof reviewFormSchema>;

export { updateMyProfileSchema } from "./user-schemas";
export type { UpdateMyProfileFormValues } from "./user-schemas";
