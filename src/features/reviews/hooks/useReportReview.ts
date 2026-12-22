"use client";

import { useCallback, useRef, useState } from "react";

import { isApiError, type ApiError } from "@/lib/api";
import { getUserCopy, type UserCopyEntry } from "@/lib/api/error-codes";
import { getQueryClient } from "@/providers/QueryProvider";
import { logger } from "@/shared/log";

import {
  reportReview,
  type ReviewReportReason,
} from "@/features/reviews/services/reviews.service";

export interface UseReportReviewOptions {
  onSuccess?: () => void;
  onError?: (error: ApiError) => void;
}

export interface UseReportReviewResult {
  report: (payload: {
    reason: ReviewReportReason;
    details?: string;
  }) => Promise<boolean>;
  isLoading: boolean;
  reported: boolean;
  isAlreadyReported: boolean;
  error: ApiError | null;
  errorCopy: UserCopyEntry | null;
  clearReportSuccess: () => void;
  resetError: () => void;
}

export function useReportReview(
  reviewId: string,
  options: UseReportReviewOptions = {},
): UseReportReviewResult {
  const { onSuccess, onError } = options;

  const [isLoading, setIsLoading] = useState(false);
  const [reported, setReported] = useState(false);
  const [isAlreadyReported, setIsAlreadyReported] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const inFlightRef = useRef<Promise<boolean> | null>(null);

  const errorCopy = error ? getUserCopy(error.code) : null;

  const handleReport = useCallback(
    async ({
      reason,
      details,
    }: {
      reason: ReviewReportReason;
      details?: string;
    }): Promise<boolean> => {
      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      setIsLoading(true);
      setError(null);
      setIsAlreadyReported(false);
      setReported(false);

      const core = (async (): Promise<boolean> => {
        try {
          await reportReview(reviewId, {
            reason,
            details: details && details.trim().length > 0 ? details.trim() : null,
          });
          setReported(true);
          try {
            const qc = getQueryClient();
            void qc.invalidateQueries({ queryKey: ["reviews", "my-reported"] });
          } catch {}
          onSuccess?.();
          return true;
        } catch (err) {
          if (isApiError(err)) {
            if (err.code === "REVIEW_ALREADY_REPORTED") {
              setIsAlreadyReported(true);
              return true;
            }

            setError(err);
            onError?.(err);
            return false;
          }

          logger.warn("reviews.report", "unexpected rejection", err);
          return false;
        }
      })();

      inFlightRef.current = core;
      try {
        return await core;
      } finally {
        setIsLoading(false);
        inFlightRef.current = null;
      }
    },
    [reviewId, onSuccess, onError],
  );

  const clearReportSuccess = useCallback(() => {
    setReported(false);
    setIsAlreadyReported(false);
  }, []);

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return {
    report: handleReport,
    isLoading,
    reported,
    isAlreadyReported,
    error,
    errorCopy,
    clearReportSuccess,
    resetError,
  };
}
