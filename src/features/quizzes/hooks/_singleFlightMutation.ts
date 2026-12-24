"use client";

import { useCallback, useRef, useState } from "react";

import { isApiError } from "@/lib/api";
import { inspectEnvelope } from "@/lib/api/core/unwrap";
import { getQueryClient } from "@/providers/QueryProvider";

import type { ApiError } from "@/lib/api";

export function unwrapEnvelopeOrThrow<T>(
  response: unknown,
  errorMessage: string,
): T {
  const unwrapped = inspectEnvelope<T>(response);
  if (unwrapped.kind !== "envelope" || !unwrapped.value) {
    throw new Error(errorMessage);
  }
  return unwrapped.value;
}

export function invalidateQuizQueryKeys(
  keys: ReadonlyArray<readonly unknown[]>,
): void {
  const queryClient = getQueryClient();
  for (const queryKey of keys) {
    void queryClient.invalidateQueries({ queryKey });
  }
}

export interface UseSingleFlightMutationOptions<
  TArgs extends unknown[],
  TResult,
> {
  onSuccess?: (result: TResult) => void;
  onError?: (error: ApiError) => void;
  getActiveId?: (...args: TArgs) => string;
}

export function useSingleFlightMutation<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  options?: UseSingleFlightMutationOptions<TArgs, TResult>,
) {
  const [isPending, setIsPending] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const inFlightRef = useRef<Promise<TResult> | null>(null);

  const fnRef = useRef(fn);
  fnRef.current = fn;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const execute = useCallback(async (...args: TArgs): Promise<TResult> => {
    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    setIsPending(true);
    setError(null);
    if (optionsRef.current?.getActiveId) {
      setActiveId(optionsRef.current.getActiveId(...args));
    }

    const core = (async (): Promise<TResult> => {
      try {
        const result = await fnRef.current(...args);
        optionsRef.current?.onSuccess?.(result);
        return result;
      } catch (err) {
        if (isApiError(err)) {
          setError(err);
          optionsRef.current?.onError?.(err);
        }
        throw err;
      }
    })();

    inFlightRef.current = core;

    try {
      return await core;
    } finally {
      inFlightRef.current = null;
      setIsPending(false);
      setActiveId(null);
    }
  }, []);

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return { execute, isPending, activeId, error, resetError };
}
