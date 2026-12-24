"use client";

import { unwrapEnvelope } from "@/lib/api";
import { useListPaymentProducts } from "@/lib/api/generated/hooks/payments/payments";
import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { env } from "@/shared/config/env";

import { PAYMENT_QUERY_KEYS } from "../constants/payment.constants";

import type { PaymentProduct, PaymentProductType } from "../types/payment.types";

export function usePaymentProducts(params?: {
  currency?: string;
  type?: PaymentProductType;
}) {
  const queryClient = useResolvedQueryClient();
  const enabled = env.paymentsEnabled;

  const queryParams = {
    ...(params?.currency ? { currency: params.currency } : {}),
    ...(params?.type ? { type: params.type } : {}),
  };

  return useListPaymentProducts<PaymentProduct[]>(
    queryParams,
    {
      query: {
        queryKey: PAYMENT_QUERY_KEYS.products(params?.currency),
        enabled,
        staleTime: 60_000,
        select: (envelope) =>
          unwrapEnvelope<PaymentProduct[]>(
            envelope as unknown as { data?: PaymentProduct[] },
            "Payment products response missing data",
          ),
      },
    },
    queryClient,
  );
}
