"use client";

import { unwrapEnvelope } from "@/lib/api";
import { useSupportControllerGetFaqs } from "@/lib/api/generated/hooks/support/support";

import type { FaqCategoryDto } from "@/lib/api/generated/schemas";

export function useSupportFaqs() {
  return useSupportControllerGetFaqs<FaqCategoryDto[]>({
    query: {
      staleTime: 5 * 60_000,
      retry: false,
      select: (response) =>
        Array.isArray(response)
          ? (response as unknown as FaqCategoryDto[])
          : unwrapEnvelope(
              response as unknown as { data?: FaqCategoryDto[] },
              "FAQs response missing data envelope",
            ),
    },
  });
}
