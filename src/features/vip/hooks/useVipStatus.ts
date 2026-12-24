"use client";

import { useEffect } from "react";

import { unwrapEnvelope } from "@/lib/api";
import { useGetMyVipStatus } from "@/lib/api/generated/hooks/vip/vip";
import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useUserStore } from "@/features/users/store/user-store";

import type { VipStatus } from "../types/vip.types";

const VIP_ME_QUERY_KEY = ["vip", "me"] as const;

export function useVipStatus(options?: { enabled?: boolean }) {
  const queryClient = useResolvedQueryClient();
  const { isAuthenticated } = useAuthSession();
  const enabled = (options?.enabled ?? true) && Boolean(isAuthenticated);

  const query = useGetMyVipStatus<VipStatus>(
    {
      query: {
        queryKey: VIP_ME_QUERY_KEY,
        enabled,
        staleTime: 60_000,
        select: (raw) =>
          unwrapEnvelope(
            raw as unknown as { data?: VipStatus },
            "VIP status response missing data",
          ),
      },
    },
    queryClient,
  );

  // Keep the persisted Zustand user store in sync whenever live VIP status resolves.
  useEffect(() => {
    const vipData = query.data;
    if (!vipData) return;
    const { user, setUser } = useUserStore.getState();
    if (!user) return;
    const nextExpiresAt = vipData.isVip ? (vipData.vipExpiresAt ?? null) : null;
    if (user.isVip !== vipData.isVip || user.vipExpiresAt !== nextExpiresAt) {
      setUser({
        ...user,
        isVip: vipData.isVip,
        vipExpiresAt: nextExpiresAt,
      });
    }
  }, [query.data]);

  return query;
}
