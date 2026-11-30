"use client";

import { useCallback } from "react";

import { useQuery, type QueryKey } from "@tanstack/react-query";

import { coerceToApiError, isApiError } from "@/lib/api";

import type { ApiError } from "@/lib/api";
import type {
  TimeSeriesDto,
  UserActivityItemDto,
  UserAnalyticsResponseDto,
  UserProfileBundleResponseDto,
  UserSummaryResponseDto,
} from "@/lib/api/generated/schemas";

export interface ProfileBundleResult {
  summary: UserSummaryResponseDto | null;
  analytics: UserAnalyticsResponseDto | null;
  xpHistory: TimeSeriesDto | null;
  recentActivity: readonly UserActivityItemDto[];
  notFound: boolean;
  isLoading: boolean;
  error: ApiError | null;
  retry: () => Promise<void>;
  isRetrying: boolean;
}

const EMPTY_ACTIVITY: readonly UserActivityItemDto[] = [];

function isNotFoundError(err: unknown): boolean {
  return isApiError(err) && err.status === 404;
}

export function useProfileBundleBase(options: {
  queryKey: QueryKey;
  enabled: boolean;
  label: string;
  fetchEnvelope: () => Promise<{ data?: UserProfileBundleResponseDto } | null | undefined>;
}): ProfileBundleResult {
  const { queryKey, enabled, label, fetchEnvelope } = options;

  const query = useQuery<UserProfileBundleResponseDto, ApiError>({
    queryKey,
    queryFn: async () => {
      let response: UserProfileBundleResponseDto | null;
      try {
        const envelope = await fetchEnvelope();
        response =
          (envelope?.data as UserProfileBundleResponseDto | undefined) ?? null;
      } catch (err) {
        if (isApiError(err)) {
          throw err;
        }
        throw coerceToApiError(err);
      }

      if (
        response === null ||
        typeof response !== "object" ||
        !("summary" in response)
      ) {
        throw coerceToApiError(
          new Error(`[${label}] malformed profile bundle envelope`),
        );
      }
      return response;
    },
    enabled,
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const retry = useCallback(async () => {
    if (!enabled) return;
    await query.refetch();
  }, [enabled, query]);

  const rawError = query.error ?? null;
  const notFound =
    enabled &&
    !query.isLoading &&
    rawError !== null &&
    isNotFoundError(rawError);
  const error =
    enabled && rawError !== null && !isNotFoundError(rawError)
      ? rawError
      : null;

  const data = enabled ? (query.data ?? null) : null;

  return {
    summary: data?.summary ?? null,
    analytics: data?.analytics ?? null,
    xpHistory: data?.xpHistory ?? null,
    recentActivity: data?.recentActivity ?? EMPTY_ACTIVITY,
    notFound,
    isLoading: enabled ? query.isLoading : false,
    error,
    retry,
    isRetrying: enabled ? query.isRefetching : false,
  };
}
