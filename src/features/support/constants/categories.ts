import type { ContactFormDtoCategory } from "@/lib/api/generated/schemas";

export const SUPPORT_CATEGORY_IDS = [
  "general",
  "account",
  "billing",
  "quiz-creation",
  "tournaments",
  "privacy",
  "technical",
] as const satisfies readonly ContactFormDtoCategory[];

export type SupportCategoryId = (typeof SUPPORT_CATEGORY_IDS)[number];

export interface SupportCategoryMeta {
  readonly id: SupportCategoryId;
  readonly label: string;
}

export const SUPPORT_CATEGORIES: readonly SupportCategoryMeta[] = [
  { id: "account", label: "Account" },
  { id: "billing", label: "Billing" },
  { id: "quiz-creation", label: "Quiz Creation" },
  { id: "tournaments", label: "Tournaments" },
  { id: "privacy", label: "Privacy" },
  { id: "technical", label: "Technical Issues" },
  { id: "general", label: "General" },
] as const;

export function isSupportCategoryId(value: string): value is SupportCategoryId {
  return (SUPPORT_CATEGORY_IDS as readonly string[]).includes(value);
}
