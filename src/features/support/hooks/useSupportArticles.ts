"use client";

import { unwrapEnvelope } from "@/lib/api";
import { useSupportControllerGetArticles } from "@/lib/api/generated/hooks/support/support";

import type { SupportArticleDto } from "@/lib/api/generated/schemas";

export function useSupportArticles() {
  return useSupportControllerGetArticles<SupportArticleDto[]>({
    query: {
      staleTime: 5 * 60_000,
      retry: false,
      select: (response) =>
        Array.isArray(response)
          ? (response as unknown as SupportArticleDto[])
          : unwrapEnvelope(
              response as unknown as { data?: SupportArticleDto[] },
              "Support articles response missing data envelope",
            ),
    },
  });
}
