"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ApiError } from "@/lib/api/core/ApiError";

import {
  mapPasswordError,
  mapSessionError,
} from "@/features/auth/errors/auth-errors";

import type {
  PasswordErrorClassification,
  SessionErrorClassification,
} from "@/features/auth/errors/auth-errors";

export type AsyncFetchStatus = "idle" | "loading" | "success" | "error";
export type AsyncMutationStatus = "idle" | "pending" | "success" | "error";

export interface SessionActionError {
  classification: SessionErrorClassification;
  cause: ApiError | unknown;
}

export function toApiErrorOrNull(err: unknown): ApiError | null {
  return err && typeof err === "object" && "code" in err && "status" in err
    ? (err as ApiError)
    : null;
}

export function classifyPasswordError(
  cause: unknown,
): PasswordErrorClassification {
  if (
    cause &&
    typeof cause === "object" &&
    "code" in cause &&
    "status" in cause &&
    "validationMessages" in cause
  ) {
    const apiErr = cause as ApiError;
    return mapPasswordError({
      code: String(apiErr.code ?? ""),
      status: Number(apiErr.status ?? 0),
      validationMessages: Array.isArray(apiErr.validationMessages)
        ? apiErr.validationMessages
        : [],
    });
  }

  return mapPasswordError({ code: "", status: 0 });
}

export function classifySessionError(
  cause: unknown,
  target: "self" | "other" | "revoke-others" | "logout-all",
): SessionActionError {
  const apiErr = cause instanceof ApiError ? cause : null;
  const classification = mapSessionError({
    code: apiErr?.code ?? "UNKNOWN",
    status: apiErr?.status ?? 0,
    target,
  });
  return { classification, cause };
}

export function useDeduplicatedFetch<TData>(
  fetchFn: () => Promise<TData>,
  initialData: TData,
) {
  const [state, setState] = useState<{
    data: TData;
    status: AsyncFetchStatus;
    error: ApiError | null;
  }>({
    data: initialData,
    status: "idle",
    error: null,
  });

  const inFlightRef = useRef<Promise<void> | null>(null);
  const mountedRef = useRef(true);
  const fetchFnRef = useRef(fetchFn);
  fetchFnRef.current = fetchFn;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refetch = useCallback(async (): Promise<void> => {
    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    const promise = (async () => {
      setState((prev) => ({ ...prev, status: "loading", error: null }));
      try {
        const data = await fetchFnRef.current();
        if (!mountedRef.current) return;
        setState({ data, status: "success", error: null });
      } catch (err: unknown) {
        if (!mountedRef.current) return;
        setState((prev) => ({
          ...prev,
          status: "error",
          error: toApiErrorOrNull(err),
        }));
      }
    })().finally(() => {
      inFlightRef.current = null;
    });

    inFlightRef.current = promise;
    return promise;
  }, []);

  const setData = useCallback((updater: (current: TData) => TData) => {
    setState((prev) => ({ ...prev, data: updater(prev.data) }));
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    ...state,
    refetch,
    setData,
  };
}

export function useConfirmedSessionAction(config: {
  target: "revoke-others" | "logout-all";
  run: () => Promise<void>;
  onAfterSuccess?: () => void;
  onAfterError?: () => Promise<void> | void;
}) {
  const [requiresConfirmation, setRequiresConfirmation] = useState(false);
  const [status, setStatus] = useState<AsyncMutationStatus>("idle");
  const [error, setError] = useState<SessionActionError | null>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const configRef = useRef(config);
  configRef.current = config;

  const execute = useCallback(
    async (args?: { confirmed: boolean }): Promise<void> => {
      if (args?.confirmed !== true) {
        setRequiresConfirmation(true);
        setStatus("idle");
        setError(null);
        return;
      }

      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      setRequiresConfirmation(false);
      setStatus("pending");
      setError(null);

      const promise = (async (): Promise<void> => {
        try {
          await configRef.current.run();
          setStatus("success");
          configRef.current.onAfterSuccess?.();
        } catch (cause: unknown) {
          setError(classifySessionError(cause, configRef.current.target));
          setStatus("error");
          await configRef.current.onAfterError?.();
        } finally {
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = promise;
      return promise;
    },
    [],
  );

  const cancelConfirmation = useCallback((): void => {
    setRequiresConfirmation(false);
    setStatus("idle");
    setError(null);
  }, []);

  const reset = useCallback((): void => {
    setRequiresConfirmation(false);
    setStatus("idle");
    setError(null);
    inFlightRef.current = null;
  }, []);

  return useMemo(
    () => ({
      requiresConfirmation,
      status,
      error,
      execute,
      cancelConfirmation,
      reset,
    }),
    [requiresConfirmation, status, error, execute, cancelConfirmation, reset],
  );
}
