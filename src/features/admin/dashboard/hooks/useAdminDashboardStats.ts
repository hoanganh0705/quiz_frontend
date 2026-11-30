"use client";

import { useQuery } from "@tanstack/react-query";

import { coerceToApiError, type ApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { ADMIN_DASHBOARD_KEYS } from "../query-keys";
import {
  getAdminDashboardStats,
  type AdminDashboardStatsDto,
} from "../services/adminDashboardService";

export interface UseAdminDashboardStatsResult {
  readonly stats: AdminDashboardStatsDto | null;
  readonly isLoading: boolean;
  readonly error: ApiError | null;
  readonly refetch: () => void;
}

export function useAdminDashboardStats(): UseAdminDashboardStatsResult {
  const { data, isLoading, error, refetch } = useQuery<
    AdminDashboardStatsDto,
    ApiError
  >(
    {
      queryKey: ADMIN_DASHBOARD_KEYS.stats(),
      queryFn: async () => {
        try {
          return await getAdminDashboardStats();
        } catch (err) {
          throw coerceToApiError(err);
        }
      },
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
    getQueryClient(),
  );

  return {
    stats: data ?? null,
    isLoading: isLoading && data === undefined,
    error: error ?? null,
    refetch: () => {
      void refetch();
    },
  };
}
