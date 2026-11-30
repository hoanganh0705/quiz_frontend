"use client";

import { useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError, getUsers } from "@/lib/api";

import { USERS_KEYS } from "@/features/users/query-keys";

export interface UseUserByUsernameResult {
  userId: string | null;
  isLoading: boolean;
  error: ApiError | null;
}

export function useUserByUsername(
  username: string | null,
  enabled = true,
): UseUserByUsernameResult {
  const normalized = username?.trim() ?? "";
  const active = enabled && normalized.length > 0;

  const query = useQuery<string | null>({
    queryKey: USERS_KEYS.byUsername(normalized),
    queryFn: async () => {
      const response =
        await getUsers().userControllerGetUserByUsername(normalized);
      const data = (response as { data?: { userId?: string } } | undefined)
        ?.data;
      return typeof data?.userId === "string" ? data.userId : null;
    },
    enabled: active,
    staleTime: 60_000,
    retry: (failureCount, err) => {
      const apiErr = coerceToApiError(err);
      if (apiErr.status === 404 || apiErr.status === 400) return false;
      return failureCount < 2;
    },
  });

  const error = useMemo<ApiError | null>(
    () => (query.error ? coerceToApiError(query.error) : null),
    [query.error],
  );

  return {
    userId: active ? (query.data ?? null) : null,
    isLoading: active ? query.isLoading : false,
    error: active ? error : null,
  };
}
