"use client";

import { useQuery } from "@tanstack/react-query";

import { SUPPORT_KEYS } from "@/features/support/query-keys";
import { getSupportInfo } from "@/features/support/services/support.service";

import type { SupportInfo } from "@/features/support/services/support.service";

export function useSupportInfo() {
  return useQuery<SupportInfo, Error>({
    queryKey: SUPPORT_KEYS.info(),
    queryFn: getSupportInfo,
    staleTime: 10 * 60_000,
    retry: false,
  });
}
