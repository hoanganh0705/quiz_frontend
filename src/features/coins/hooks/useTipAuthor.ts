"use client";

import { useCallback, useMemo } from "react";
import { ApiError, useOptimisticMutation } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { getQueryClient } from "@/providers/QueryProvider";
import { useToast } from "@/providers/ToastProvider";

import { tipUser } from "@/features/coins/services/coins.service";
import type {
  CoinErrorCode,
  TipAuthorRequest,
} from "@/features/coins/types/coin.types";
import { COIN_CACHE_KEYS } from "@/features/coins/types/coin.types";

export type UseTipAuthorResult = {
  tip: (input: TipAuthorRequest, idempotencyKey?: string) => void;
  isPending: boolean;
  error: CoinErrorCode | null;
};

function classifyCoinError(cause: unknown): CoinErrorCode {
  if (cause instanceof ApiError) {
    return (cause.code as CoinErrorCode) ?? "GLOBAL_INTERNAL_ERROR";
  }
  return "GLOBAL_INTERNAL_ERROR";
}

const COOLDOWN_MS = 750;

export function useTipAuthor(): UseTipAuthorResult {
  const isPlaceholder = false;
  const toast = useToast();
  const { mutate: dispatch, isInFlight, lastResult } = useOptimisticMutation();

  const revalidate = useCallback(async (): Promise<void> => {
    try {
      const qc = getQueryClient();
      await qc.invalidateQueries({
        predicate: (query) =>
          Array.isArray(query.queryKey) &&
          query.queryKey[0] === "coins" &&
          (query.queryKey[1] === "wallet" ||
            query.queryKey[1] === "transactions"),
      });
    } catch {}
  }, []);

  const error: CoinErrorCode | null =
    lastResult && lastResult.status === "reverted"
      ? classifyCoinError(lastResult.apiError)
      : null;

  const result = useMemo<UseTipAuthorResult>(() => {
    if (isPlaceholder) {
      return Object.freeze({
        tip: () => {
          /* no-op */
        },
        isPending: false,
        error: null,
      });
    }

    const tip = (input: TipAuthorRequest, idempotencyKey?: string): void => {
      void dispatch({
        key: COIN_CACHE_KEYS.wallet(),
        optimisticData: (current) => current,
        run: async () => {
          await tipUser(input, idempotencyKey);
          await revalidate();
        },
        onSuccess: () => {
          toast.success("Tip sent!", "Your coins have been sent to the author.");
        },
        onError: (cause) => {
          pushErrorToast(toast, cause, "Couldn't send tip");
        },
        cooldownMs: COOLDOWN_MS,
      });
    };

    return Object.freeze({
      tip,
      isPending: isInFlight,
      error,
    });
  }, [isPlaceholder, dispatch, isInFlight, error, revalidate, toast]);

  return result;
}
