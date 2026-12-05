"use client";

import { useQuery } from "@tanstack/react-query";

import { useResolvedQueryClient } from "@/providers/QueryProvider";
import { env } from "@/shared/config/env";

import { PAYMENT_QUERY_KEYS } from "../constants/payment.constants";
import { listPaymentProducts } from "../services/payments.service";

import type { PaymentProductType } from "../types/payment.types";

export function usePaymentProducts(params?: {
  currency?: string;
  type?: PaymentProductType;
}) {
  const queryClient = useResolvedQueryClient();
  const enabled = env.paymentsEnabled;

  return useQuery(
    {
      queryKey: PAYMENT_QUERY_KEYS.products(params?.currency),
      queryFn: () => listPaymentProducts(params),
      enabled,
      staleTime: 60_000,
    },
    queryClient,
  );
}
