import { z } from "zod";

import {
  STORAGE_PUBLIC_ID_INVALID_MESSAGE,
  STORAGE_PUBLIC_ID_TAIL_PATTERN,
} from "@/lib/storage/public-id-pattern";

export const updateMyProfileSchema = z
  .object({
    displayName: z
      .string()
      .max(100, "Display name cannot exceed 100 characters.")
      .optional(),

    bio: z
      .string()
      .max(500, "Bio cannot exceed 500 characters.")
      .optional()
      .nullable(),

    pronouns: z
      .string()
      .max(30, "Pronouns cannot exceed 30 characters.")
      .optional()
      .nullable(),

    location: z
      .string()
      .max(100, "Location cannot exceed 100 characters.")
      .optional()
      .nullable(),

    websiteUrl: z
      .string()
      .url("Website URL must be a valid URL.")
      .max(2048, "Website URL cannot exceed 2048 characters.")
      .optional()
      .nullable()
      .or(z.literal("")),

    avatarPublicId: z
      .string()
      .regex(STORAGE_PUBLIC_ID_TAIL_PATTERN, STORAGE_PUBLIC_ID_INVALID_MESSAGE)
      .or(z.literal(""))
      .optional()
      .nullable(),
  })
  .strict();

export type UpdateMyProfileFormValues = z.infer<typeof updateMyProfileSchema>;
