"use client";

import { useMutation } from "@tanstack/react-query";

import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { PAYMENT_QUERY_KEYS } from "../constants/payment.constants";
import { cancelPaymentOrder } from "../services/payments.service";

export function useCancelPaymentOrder(orderId: string) {
  const queryClient = useResolvedQueryClient();

  return useMutation(
    {
      mutationFn: (reason?: string) => cancelPaymentOrder(orderId, reason),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.order(orderId),
        });
        void queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.all,
        });
      },
    },
    queryClient,
  );
}
