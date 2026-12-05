"use client";

import { useCallback, useEffect } from "react";

import { useQuery } from "@tanstack/react-query";

import { useResolvedQueryClient } from "@/providers/QueryProvider";

import {
  COINS_NAMESPACE,
  PAYMENT_ORDER_UPDATED,
  emitRealtimeCrossTabInvalidation,
  subscribeToRealtimeInvalidation,
  useRealtimeEvent,
  useSocket,
} from "@/lib/realtime";

import {
  PAYMENT_POLL_CONNECTED_MS,
  PAYMENT_POLL_DISCONNECTED_MS,
  PAYMENT_QUERY_KEYS,
  isActivePaymentOrderStatus,
} from "../constants/payment.constants";
import { getPaymentOrder } from "../services/payments.service";

import type { PaymentOrderUpdatedPayload } from "@/lib/realtime";

/**
 * Push-first + mobile-resilient order synchronization:
 * 1. Listens to `payment:order_updated` on the existing `/coins` Socket.IO room.
 * 2. Runs a safety poll while `status` is `pending` or `paid` (10s connected, 3s disconnected).
 * 3. Immediately refetches on `document.visibilitychange` (`visible`) and `window.focus`
 *    so mobile users returning from their banking app get instant confirmation.
 * 4. Syncs wallet, transactions, and order state across open browser tabs via BroadcastChannel.
 */
export function usePaymentOrderSync(orderId: string) {
  const queryClient = useResolvedQueryClient();

  const { socket, connectionState } = useSocket(COINS_NAMESPACE, {
    autoConnect: Boolean(orderId),
    enabled: Boolean(orderId),
  });

  const isSocketConnected = connectionState === "connected";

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
        return isSocketConnected
          ? PAYMENT_POLL_CONNECTED_MS
          : PAYMENT_POLL_DISCONNECTED_MS;
      },
    },
    queryClient,
  );

  const invalidatePaymentAndCoins = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: PAYMENT_QUERY_KEYS.order(orderId),
    });
    void queryClient.invalidateQueries({
      queryKey: PAYMENT_QUERY_KEYS.all,
    });
    void queryClient.invalidateQueries({
      predicate: (q) =>
        Array.isArray(q.queryKey) && q.queryKey[0] === "coins",
    });
  }, [orderId, queryClient]);

  const handleOrderUpdated = useCallback(
    (raw: unknown) => {
      const payload = raw as Partial<PaymentOrderUpdatedPayload>;
      if (payload.orderId !== orderId) return;

      invalidatePaymentAndCoins();
      emitRealtimeCrossTabInvalidation({ type: "payment", orderId });
      emitRealtimeCrossTabInvalidation({ type: "coin" });
    },
    [invalidatePaymentAndCoins, orderId],
  );

  useRealtimeEvent(socket, PAYMENT_ORDER_UPDATED, handleOrderUpdated, {
    enabled: Boolean(orderId) && isSocketConnected,
  });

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
        invalidatePaymentAndCoins();
      }
    });
  }, [invalidatePaymentAndCoins, orderId]);

  return {
    ...query,
    isSocketConnected,
  };
}
