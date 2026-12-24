"use client";

import { useCallback, useEffect, useRef } from "react";

import { useQuery } from "@tanstack/react-query";

import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { useUserStore } from "@/features/users/store/user-store";

import { subscribeToRealtimeInvalidation } from "@/lib/realtime";

import {
  PAYMENT_POLL_DISCONNECTED_MS,
  PAYMENT_QUERY_KEYS,
  isActivePaymentOrderStatus,
} from "../constants/payment.constants";
import { getPaymentOrder } from "../services/payments.service";

/**
 * Mobile-resilient order synchronization:
 * 1. Polls while `status` is `pending` or `paid`.
 * 2. Immediately refetches on `document.visibilitychange` (`visible`) and `window.focus`
 *    so mobile users returning from their banking app get instant confirmation.
 * 3. Syncs order state across open browser tabs via BroadcastChannel.
 */
export function usePaymentOrderSync(orderId: string) {
  const queryClient = useResolvedQueryClient();

  const query = useQuery(
    {
      queryKey: PAYMENT_QUERY_KEYS.order(orderId),
      queryFn: () => getPaymentOrder(orderId),
      enabled: Boolean(orderId),
      refetchOnWindowFocus: true,
      refetchInterval: (q) => {
        const status = q.state.data?.status;
        if (!status || !isActivePaymentOrderStatus(status)) {
          return false;
        }
        return PAYMENT_POLL_DISCONNECTED_MS;
      },
    },
    queryClient,
  );

  const syncedFulfilledRef = useRef<string | null>(null);

  const invalidatePayment = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: PAYMENT_QUERY_KEYS.order(orderId),
    });
    void queryClient.invalidateQueries({
      queryKey: PAYMENT_QUERY_KEYS.all,
    });
    void queryClient.invalidateQueries({
      queryKey: ["vip"],
    });
    void useUserStore.getState().fetchCurrentUser();
  }, [orderId, queryClient]);

  // Immediately refresh user profile + VIP status when the order settles as fulfilled.
  useEffect(() => {
    if (
      query.data?.status === "fulfilled" &&
      syncedFulfilledRef.current !== orderId
    ) {
      syncedFulfilledRef.current = orderId;
      void queryClient.invalidateQueries({ queryKey: ["vip"] });
      void useUserStore.getState().fetchCurrentUser();
    }
  }, [orderId, query.data?.status, queryClient]);

  // Immediate refresh when returning from mobile banking apps (visibilitychange / focus).
  useEffect(() => {
    if (!orderId) return;

    const handleResume = () => {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({
          queryKey: PAYMENT_QUERY_KEYS.order(orderId),
        });
      }
    };

    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("focus", handleResume);
    return () => {
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("focus", handleResume);
    };
  }, [orderId, queryClient]);

  // Cross-tab BroadcastChannel sync.
  useEffect(() => {
    return subscribeToRealtimeInvalidation((event) => {
      if (
        event.type === "payment" &&
        (!event.orderId || event.orderId === orderId)
      ) {
        invalidatePayment();
      }
    });
  }, [invalidatePayment, orderId]);

  return {
    ...query,
    isSocketConnected: false,
  };
}
