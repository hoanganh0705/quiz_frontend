"use client";

import Link from "next/link";

import { ArrowRight, Clock } from "lucide-react";

import { Button } from "@/components/ui/Button";

import { env } from "@/shared/config/env";

import { formatMinorCurrency } from "../constants/payment.constants";
import { usePaymentOrders } from "../hooks/usePaymentOrders";

export function PendingPaymentBanner(): React.ReactElement | null {
  const { items } = usePaymentOrders({
    status: "pending",
    limit: 1,
    enabled: env.paymentsEnabled,
  });

  if (!env.paymentsEnabled) return null;

  const activeOrder = items[0];
  if (!activeOrder) return null;

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3"
      role="status"
      data-testid="pending-payment-banner"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Clock
          className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
          aria-hidden="true"
        />
        <p className="text-sm text-foreground">
          You have an unfinished payment for{" "}
          <span className="font-semibold">{activeOrder.productName}</span> (
          <span className="font-mono tabular-nums">
            {formatMinorCurrency(activeOrder.amountMinor, activeOrder.currency)}
          </span>
          ).
        </p>
      </div>
      <Button asChild size="sm" className="rounded-md shrink-0">
        <Link href={`/payments/${activeOrder.orderId}`}>
          Resume Payment
          <ArrowRight className="h-3.5 w-3.5 ml-1.5" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
