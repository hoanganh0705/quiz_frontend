"use client";

import { useCallback } from "react";

import { getSecurityDashboard } from "@/features/auth/services/auth.service";

import { useDeduplicatedFetch } from "./_auth-hook-helpers";

import type { AccountSecurityDto, ApiError } from "@/lib/api";

export type SecurityDashboardStatus = "idle" | "loading" | "success" | "error";

export interface UseSecurityDashboardResult {
  data: AccountSecurityDto | null;
  status: SecurityDashboardStatus;
  error: ApiError | null;
  refetch: () => Promise<void>;
}

export interface UseSecurityDashboardDeps {
  fetchSecurityDashboard: () => Promise<AccountSecurityDto>;
}

export const defaultSecurityDashboardDeps: UseSecurityDashboardDeps = {
  fetchSecurityDashboard: getSecurityDashboard,
};

export function useSecurityDashboard(
  deps: UseSecurityDashboardDeps = defaultSecurityDashboardDeps,
): UseSecurityDashboardResult {
  const fetchDashboard = useCallback(
    () => deps.fetchSecurityDashboard(),
    [deps],
  );

  const { data, status, error, refetch } =
    useDeduplicatedFetch<AccountSecurityDto | null>(fetchDashboard, null);

  return { data, status, error, refetch };
}
