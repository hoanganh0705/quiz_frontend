"use client";

import { useQuery } from "@tanstack/react-query";

import { getQueryClient } from "@/providers/QueryProvider";

import { ApiError, coerceToApiError } from "@/lib/api";

import { useAuthSessionId } from "@/features/auth/hooks/use-auth-session-id";
import { REVIEW_KEYS } from "@/features/reviews/query-keys";
import { listMyReportedReviews } from "@/features/reviews/services/reviews.service";

import type {
  ReportedReviewItemDto,
  UserReviewControllerListMyReportedReviewsStatus,
} from "@/lib/api/generated/schemas";

export interface UseMyReportedReviewsResult {
  reports: readonly ReportedReviewItemDto[];
  isLoading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

export function useMyReportedReviews(
  status?: UserReviewControllerListMyReportedReviewsStatus,
): UseMyReportedReviewsResult {
  const sessionId = useAuthSessionId();

  const { data, isLoading, error, refetch } = useQuery(
    {
      queryKey: REVIEW_KEYS.myReported(sessionId ?? "anon", status),
      queryFn: () =>
        listMyReportedReviews({
          limit: 20,
          ...(status ? { status } : {}),
        }),
      enabled: Boolean(sessionId),
      staleTime: 60_000,
    },
    getQueryClient(),
  );

  return {
    reports: data ?? [],
    isLoading,
    error: error ? coerceToApiError(error) : null,
    refetch: () => {
      void refetch();
    },
  };
}
