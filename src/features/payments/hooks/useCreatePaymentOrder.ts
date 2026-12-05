"use client";

import { useCallback, useRef } from "react";

import { useMutation } from "@tanstack/react-query";

import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { PAYMENT_QUERY_KEYS } from "../constants/payment.constants";
import { createPaymentOrder } from "../services/payments.service";

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `pay_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Manages client-generated `Idempotency-Key` reuse across double-clicks /
 * transient retries of the same SKU while minting a fresh key whenever the
 * user switches SKU or starts a new purchase after success.
 */
export function useCreatePaymentOrder() {
  const queryClient = useResolvedQueryClient();
  const activeIntentRef = useRef<{ sku: string; key: string } | null>(null);

  const mutation = useMutation(
    {
      mutationFn: async (productSku: string) => {
        if (
          !activeIntentRef.current ||
          activeIntentRef.current.sku !== productSku
        ) {
          activeIntentRef.current = {
            sku: productSku,
            key: generateIdempotencyKey(),
          };
        }
        return createPaymentOrder({
          productSku,
          idempotencyKey: activeIntentRef.current.key,
        });
      },
      onSuccess: (order) => {
        activeIntentRef.current = null;
        queryClient.setQueryData(
          PAYMENT_QUERY_KEYS.order(order.orderId),
          order,
        );
        void queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.all,
        });
      },
    },
    queryClient,
  );

  const resetIdempotencyIntent = useCallback(() => {
    activeIntentRef.current = null;
  }, []);

  return {
    ...mutation,
    resetIdempotencyIntent,
  };
}
