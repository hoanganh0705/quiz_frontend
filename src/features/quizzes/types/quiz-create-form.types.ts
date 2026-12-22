import type { CreateQuizDto } from "@/lib/api/generated/schemas";

export interface SlugAvailabilityResult {
  available: boolean;
  slug: string;
}

export type CreateQuizSubmitPayload = CreateQuizDto;

export interface CreateQuizSuccessResult {
  id: string;
  slug: string;
}
