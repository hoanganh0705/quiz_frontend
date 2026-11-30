"use client";

import { useQuery } from "@tanstack/react-query";

import { SUPPORT_KEYS } from "@/features/support/query-keys";
import { getSupportArticles } from "@/features/support/services/support.service";

import type { SupportArticle } from "@/features/support/services/support.service";

export function useSupportArticles() {
  return useQuery<SupportArticle[], Error>({
    queryKey: SUPPORT_KEYS.articles(),
    queryFn: getSupportArticles,
    staleTime: 5 * 60_000,
    retry: false,
  });
}
