"use client";

import { useQuery } from "@tanstack/react-query";

import { SUPPORT_KEYS } from "@/features/support/query-keys";
import { getFAQs } from "@/features/support/services/support.service";

import type { FAQCategory } from "@/features/support/services/support.service";

export function useSupportFaqs() {
  return useQuery<FAQCategory[], Error>({
    queryKey: SUPPORT_KEYS.faqs(),
    queryFn: getFAQs,
    staleTime: 5 * 60_000,
    retry: false,
  });
}
