"use client";

import { useQuery } from "@tanstack/react-query";

import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";

import { VIP_QUERY_KEYS, getMyVipStatus } from "../services/vip.service";

export function useVipStatus(options?: { enabled?: boolean }) {
  const queryClient = useResolvedQueryClient();
  const { isAuthenticated } = useAuthSession();
  const enabled = (options?.enabled ?? true) && Boolean(isAuthenticated);

  return useQuery(
    {
      queryKey: VIP_QUERY_KEYS.me(),
      queryFn: getMyVipStatus,
      enabled,
      staleTime: 60_000,
    },
    queryClient,
  );
}
