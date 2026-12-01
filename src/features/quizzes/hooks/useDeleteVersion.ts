"use client";

import { useCallback, useRef, useState } from "react";

import { getQueryClient } from "@/providers/QueryProvider";
import { isApiError, type ApiError } from "@/lib/api";

import { QUIZ_KEYS } from "@/features/quizzes/query-keys";
import { deleteQuizVersion } from "@/features/quizzes/services/quizzes.service";

export interface UseDeleteVersionOptions {
  onSuccess?: (versionId: string) => void;
  onError?: (apiError: ApiError) => void;
}

export interface UseDeleteVersionReturn {
  deleteVersion: (quizId: string, versionId: string) => Promise<boolean>;
  isLoading: boolean;
  deletingVersionId: string | null;
  error: ApiError | null;
  resetError: () => void;
}

export function useDeleteVersion(
  options: UseDeleteVersionOptions = {},
): UseDeleteVersionReturn {
  const { onSuccess, onError } = options;

  const [deletingVersionId, setDeletingVersionId] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<ApiError | null>(null);

  const inFlightRef = useRef<Promise<boolean> | null>(null);

  const deleteVersion = useCallback(
    async (quizId: string, versionId: string): Promise<boolean> => {
      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      setDeletingVersionId(versionId);
      setError(null);

      const core = (async (): Promise<boolean> => {
        try {
          await deleteQuizVersion(quizId, versionId);

          const queryClient = getQueryClient();
          void queryClient.invalidateQueries({
            queryKey: QUIZ_KEYS.versions(quizId),
          });
          void queryClient.invalidateQueries({
            queryKey: QUIZ_KEYS.version(quizId, versionId),
          });
          void queryClient.invalidateQueries({
            queryKey: QUIZ_KEYS.author(quizId),
          });
          void queryClient.invalidateQueries({
            queryKey: QUIZ_KEYS.mineAll(),
          });

          onSuccess?.(versionId);
          return true;
        } catch (err) {
          if (isApiError(err)) {
            setError(err);
            onError?.(err);
            throw err;
          }
          throw err;
        }
      })();

      inFlightRef.current = core;

      try {
        return await core;
      } finally {
        inFlightRef.current = null;
        setDeletingVersionId(null);
      }
    },
    [onSuccess, onError],
  );

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return {
    deleteVersion,
    isLoading: deletingVersionId !== null,
    deletingVersionId,
    error,
    resetError,
  };
}
