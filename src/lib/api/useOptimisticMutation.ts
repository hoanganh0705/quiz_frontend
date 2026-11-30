"use client";

import { useCallback, useRef, useState } from "react";

import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { isApiError } from "./core/ApiError";
import {
  emitCrossTabBroadcast,
  type CrossTabBroadcastBareMessage,
} from "./core/cross-tab-broadcast";

import type { ApiError } from "./core/ApiError";

export type OptimisticMutationKey = readonly unknown[];

export type OptimisticMutationPatcher<TData> = (
  current: TData | undefined,
) => TData | undefined;

export type OptimisticMutationRun<TResult> = () => Promise<TResult>;

export type OptimisticMutationStatus =
  "idle" | "pending" | "success" | "reverted" | "cooldown" | "cancelled";

export type OptimisticMutationConfirm = {
  kind: import("@/components/primitives/ConfirmDialog/confirm-copy").ConfirmKind;
  entityLabel?: string;
  typedOverride?: string;
};

export type OptimisticMutationBroadcast =
  | import("@/lib/api/core/cross-tab-broadcast").CrossTabBroadcastBareMessage
  | (() =>
      | import("@/lib/api/core/cross-tab-broadcast").CrossTabBroadcastBareMessage
      | null
      | undefined);

export type OptimisticMutationCall<TData, TResult> = {
  key: OptimisticMutationKey;

  optimisticData: OptimisticMutationPatcher<TData>;

  run: OptimisticMutationRun<TResult>;

  onSuccess?: (result: TResult) => void;

  onError?: (apiError: ApiError | unknown) => void;

  confirm?: OptimisticMutationConfirm;

  broadcasts?: OptimisticMutationBroadcast | OptimisticMutationBroadcast[];

  cooldownMs?: number;
};

export type OptimisticMutationResult<TResult> =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "success"; result: TResult }
  | { status: "reverted"; apiError: ApiError | unknown }
  | { status: "cooldown" }
  | { status: "cancelled" };

export type UseOptimisticMutationResult<TResult> = {
  lastResult: OptimisticMutationResult<TResult> | null;

  lastError: ApiError | unknown | null;

  isInFlight: boolean;

  mutate: <TData, TResult2>(
    call: OptimisticMutationCall<TData, TResult2>,
  ) => Promise<OptimisticMutationResult<TResult2>>;

  reset: () => void;
};

export const COOLDOWN_RESULT: { status: "cooldown" } = Object.freeze({
  status: "cooldown",
});

export function useOptimisticMutation(): UseOptimisticMutationResult<unknown> {
  const queryClient = useResolvedQueryClient();
  const [lastResult, setLastResult] =
    useState<OptimisticMutationResult<unknown> | null>(null);
  const [lastError, setLastError] = useState<ApiError | unknown | null>(null);
  const [isInFlight, setIsInFlight] = useState(false);

  const lastInvocationRef = useRef<number>(-Infinity);

  const reset = useCallback(() => {
    setLastResult(null);
    setLastError(null);
    setIsInFlight(false);
  }, []);

  const mutate = useCallback(
    async <TData, TResult2>(
      call: OptimisticMutationCall<TData, TResult2>,
    ): Promise<OptimisticMutationResult<TResult2>> => {
      if (call.confirm) {
        const pending: OptimisticMutationResult<TResult2> = {
          status: "pending",
        };
        setLastResult(pending);
        return pending;
      }

      const cooldownMs = call.cooldownMs ?? 500;

      const now =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - lastInvocationRef.current < cooldownMs) {
        const dropped: OptimisticMutationResult<TResult2> = {
          status: "cooldown",
        };
        setLastResult(dropped);
        return dropped;
      }
      lastInvocationRef.current = now;

      let snapshot: TData | undefined;
      try {
        snapshot = queryClient.getQueryData<TData>(call.key);
      } catch {
        // ignore
      }

      try {
        queryClient.setQueryData(call.key, call.optimisticData(snapshot));
      } catch {
        // ignore
      }

      setLastResult({ status: "pending" });
      setLastError(null);
      setIsInFlight(true);

      try {
        const result = await call.run();

        try {
          void queryClient.invalidateQueries({ queryKey: call.key });
        } catch {
          // ignore
        }

        if (call.broadcasts) {
          const list = Array.isArray(call.broadcasts)
            ? call.broadcasts
            : [call.broadcasts];
          for (const entry of list) {
            const env: CrossTabBroadcastBareMessage | null | undefined =
              typeof entry === "function"
                ? (
                    entry as () => CrossTabBroadcastBareMessage | null | undefined
                  )()
                : entry;
            if (env) emitCrossTabBroadcast(env);
          }
        }

        const success: OptimisticMutationResult<TResult2> = {
          status: "success",
          result,
        };
        setLastResult(success);
        setIsInFlight(false);
        call.onSuccess?.(result);
        return success;
      } catch (cause: unknown) {
        try {
          queryClient.setQueryData(call.key, snapshot);
        } catch {
          // ignore
        }

        const reverted: OptimisticMutationResult<TResult2> = {
          status: "reverted",
          apiError: cause,
        };
        setLastResult(reverted);
        setLastError(cause);
        setIsInFlight(false);
        call.onError?.(cause);
        return reverted;
      }
    },
    [queryClient],
  );

  return { lastResult, lastError, isInFlight, mutate, reset };
}

export function isApiErrorRejection(cause: unknown): cause is ApiError {
  return isApiError(cause);
}
