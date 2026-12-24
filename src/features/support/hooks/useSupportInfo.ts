"use client";

import { unwrapEnvelope } from "@/lib/api";
import { useSupportControllerGetInfo } from "@/lib/api/generated/hooks/support/support";

import type { SupportInfoDto } from "@/lib/api/generated/schemas";

export function useSupportInfo() {
  return useSupportControllerGetInfo<SupportInfoDto>({
    query: {
      staleTime: 10 * 60_000,
      retry: false,
      select: (response) =>
        unwrapEnvelope(
          response,
          "Support info response missing data envelope",
        ),
    },
  });
}
