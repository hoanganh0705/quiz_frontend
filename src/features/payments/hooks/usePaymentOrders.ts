"use client";

import { useMemo } from "react";

import { useCursorPaginated } from "@/lib/api/use-cursor-paginated";
import { env } from "@/shared/config/env";

import { PAYMENT_QUERY_KEYS } from "../constants/payment.constants";
import { listMyPaymentOrders } from "../services/payments.service";

import type { CursorFetcherArgs } from "@/lib/api/use-cursor-paginated.types";
import type {
  PaymentOrderStatus,
  PaymentOrderSummary,
  PaymentOrderWithId,
} from "../types/payment.types";

interface PaymentOrdersParams {
  status?: PaymentOrderStatus;
  limit: number;
}

export function usePaymentOrders(params?: {
  status?: PaymentOrderStatus;
  limit?: number;
  enabled?: boolean;
}) {
  const isEnabled = env.paymentsEnabled && (params?.enabled ?? true);
  const status = params?.status;
  const limit = params?.limit ?? 10;

  const queryParams = useMemo<PaymentOrdersParams>(
    () => ({ status, limit }),
    [status, limit],
  );

  const key = useMemo(() => PAYMENT_QUERY_KEYS.orders(status), [status]);

  const fetcher = useMemo(
    () =>
      async ({
        cursor,
        params: currentParams,
      }: CursorFetcherArgs<PaymentOrdersParams>) =>
        listMyPaymentOrders({
          status: currentParams.status,
          cursor: cursor ?? undefined,
          limit: currentParams.limit,
        }),
    [],
  );

  const result = useCursorPaginated<PaymentOrderWithId, PaymentOrdersParams>({
    key,
    paginationKind: "cursor",
    fetcher,
    params: queryParams,
    enabled: isEnabled,
    staleTime: 15_000,
  });

  return {
    items: result.items as readonly PaymentOrderSummary[],
    isLoading: result.isLoading,
    isLoadingMore: result.isLoadingMore,
    hasMore: result.hasMore,
    loadMore: result.loadMore,
    error: result.error,
    refresh: result.refresh,
  };
}
