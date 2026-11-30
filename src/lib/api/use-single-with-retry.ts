"use client";

import { useCallback, useContext, useMemo } from "react";

import { QueryClientContext, useQuery } from "@tanstack/react-query";

import { getQueryClient } from "@/providers/QueryProvider";

import { coerceToApiError } from "./error-coercion";

import type { ApiError } from "./core/ApiError";

const BACKOFF_DELAYS_MS = [250, 500, 1000] as const;

const DEFAULT_REVALIDATE_ON_FOCUS = false;

const DISABLED_QUERY_KEY = ["__useSingleWithRetry_disabled__"] as const;

export interface SingleFetcher<T> {
  (args: { signal: AbortSignal }): Promise<T>;
}

export interface UseSingleWithRetryParams<T> {
  key: readonly unknown[] | null;

  fetcher: SingleFetcher<T>;

  backoffDelaysMs?: readonly number[];

  revalidateOnFocus?: boolean;

  sleep?: (ms: number) => Promise<void>;
}

export interface UseSingleWithRetryResult<T> {
  data: T | undefined;
  isLoading: boolean;
  error: ApiError | null;
  retry: () => Promise<void>;
  isRetrying: boolean;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function useSingleWithRetry<T>(
  params: UseSingleWithRetryParams<T>,
): UseSingleWithRetryResult<T> {
  const {
    key,
    fetcher,
    backoffDelaysMs = BACKOFF_DELAYS_MS,
    revalidateOnFocus = DEFAULT_REVALIDATE_ON_FOCUS,
    sleep = defaultSleep,
  } = params;

  const contextClient = useContext(QueryClientContext);
  const queryClient = contextClient ?? getQueryClient();
  const isEnabled = key !== null;

  const { data, error, isLoading, isFetching, refetch } = useQuery<T, unknown>(
    {
      queryKey: key ?? DISABLED_QUERY_KEY,
      enabled: isEnabled,
      retry: false,
      staleTime: 0,
      gcTime: contextClient ? undefined : 0,
      refetchOnWindowFocus: revalidateOnFocus,
      queryFn: async ({ signal }): Promise<T> => {
        let attempt = 0;
        let lastError: unknown = null;

        while (attempt <= backoffDelaysMs.length) {
          if (signal.aborted) {
            throw new DOMException("aborted", "AbortError");
          }

          try {
            return await fetcher({ signal });
          } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") {
              throw err;
            }
            lastError = err;
            const apiErr = coerceToApiError(err);
            if (apiErr.status === 429 && attempt < backoffDelaysMs.length) {
              const delayMs = backoffDelaysMs[attempt] ?? 0;
              await sleep(delayMs);
              attempt += 1;
              continue;
            }
            throw apiErr;
          }
        }

        throw lastError instanceof Error
          ? lastError
          : new Error("[useSingleWithRetry] retry loop fell through");
      },
    },
    queryClient,
  );

  const coercedError = useMemo<ApiError | null>(() => {
    if (!isEnabled || !error) return null;
    return coerceToApiError(error);
  }, [isEnabled, error]);

  const retry = useCallback(async (): Promise<void> => {
    if (!isEnabled) return;
    await refetch();
  }, [isEnabled, refetch]);

  return {
    data: isEnabled ? data : undefined,
    isLoading: isEnabled ? isLoading : false,
    error: coercedError,
    retry,
    isRetrying: isEnabled ? isFetching : false,
  };
}
