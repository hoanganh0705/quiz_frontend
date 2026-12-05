"use client";

import Link from "next/link";

import { ArrowUpRight, Loader2, Receipt } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

import {
  formatMinorCurrency,
  getPackTotalCoins,
} from "../constants/payment.constants";
import { usePaymentOrders } from "../hooks/usePaymentOrders";

import { PaymentStatusBadge } from "./PaymentStatusBadge";

export function PaymentOrderHistoryList(): React.ReactElement {
  const {
    items: orders,
    isLoading,
    error,
    refresh,
    hasMore,
    isLoadingMore,
    loadMore,
  } = usePaymentOrders({ limit: 10 });

  if (isLoading) {
    return (
      <div className="space-y-3" data-testid="payment-history-loading">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-16 rounded-xl border bg-muted/40 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="rounded-xl border bg-card p-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Couldn&apos;t load your purchase history.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
        >
          Retry
        </Button>
      </Card>
    );
  }

  if (orders.length === 0) {
    return (
      <Card
        className="rounded-xl border bg-card p-8 text-center space-y-2"
        data-testid="payment-history-empty"
      >
        <Receipt
          className="h-7 w-7 mx-auto text-muted-foreground"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold text-foreground">
          No purchases yet
        </p>
        <p className="text-xs text-muted-foreground">
          Your VietQR coin pack orders and receipts will appear here.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3" data-testid="payment-order-history-list">
      {orders.map((order) => {
        const { totalCoins } = getPackTotalCoins(order.grantConfig);
        return (
          <Link
            key={order.orderId}
            href={`/payments/${order.orderId}`}
            className="group flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/80 px-4 py-3.5 transition-colors hover:border-brand/40 hover:bg-card"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-foreground group-hover:text-brand transition-colors">
                  {order.productName}
                </p>
                <PaymentStatusBadge status={order.status} />
              </div>
              <p className="text-xs text-muted-foreground font-mono">
                #{order.orderId.slice(0, 8)} &middot;{" "}
                {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="font-mono text-sm font-bold tabular-nums text-foreground">
                  {formatMinorCurrency(order.amountMinor, order.currency)}
                </p>
                {totalCoins > 0 ? (
                  <p className="font-mono text-xs tabular-nums text-amber-700 dark:text-amber-400">
                    +{totalCoins.toLocaleString("en-US")} coins
                  </p>
                ) : null}
              </div>
              <ArrowUpRight
                className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </div>
          </Link>
        );
      })}

      {hasMore ? (
        <div className="pt-2 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoadingMore}
            onClick={() => loadMore()}
          >
            {isLoadingMore ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
            ) : null}
            Load more orders
          </Button>
        </div>
      ) : null}
    </div>
  );
}
