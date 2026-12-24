"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  ChevronRight,
  Crown,
  Loader2,
  Receipt,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  DATA_TABLE_TBODY_CLASS,
  DATA_TABLE_THEAD_ROW_CLASS,
  DATA_TABLE_TR_CLASS,
  DataTableContainer,
  DataTableFilterPills,
  DataTableSearchInput,
  DataTableToolbar,
} from "@/components/ui/DataTableShell";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import { formatMinorCurrency } from "../constants/payment.constants";
import { usePaymentOrders } from "../hooks/usePaymentOrders";

import { PaymentStatusBadge } from "./PaymentStatusBadge";

import type { PaymentOrderStatus } from "../types/payment.types";

type StatusFilter = "all" | PaymentOrderStatus;

const STATUS_FILTERS: readonly { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "fulfilled", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
  { value: "failed", label: "Failed" },
];

function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatOrderTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MyPaymentsPage(): React.ReactElement {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const {
    items: orders,
    isLoading,
    error,
    refresh,
    hasMore,
    isLoadingMore,
    loadMore,
  } = usePaymentOrders({
    status: statusFilter === "all" ? undefined : statusFilter,
    limit: 20,
  });

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (order) =>
        order.productName.toLowerCase().includes(q) ||
        order.status.toLowerCase().includes(q),
    );
  }, [orders, searchQuery]);

  return (
    <div
      className={`${PAGE_CONTAINER_CLASS} space-y-6`}
      data-testid="my-payments-page"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-border pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            My Orders
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Track your VIP purchases, pending checkouts, and payment receipts.
          </p>
        </div>

        <Button asChild variant="secondary" size="sm" className="h-10 rounded-full px-4">
          <Link href="/vip">
            <Crown className="h-4 w-4 mr-1.5" aria-hidden="true" />
            VIP Plans
          </Link>
        </Button>
      </header>

      {/* Integrated Data Table Container */}
      <DataTableContainer aria-label="Order history">
        <DataTableToolbar>
          <DataTableSearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Filter by plan name…"
            ariaLabel="Filter orders by plan name"
            clearAriaLabel="Clear filter"
            className="sm:max-w-sm"
          />

          <DataTableFilterPills
            options={STATUS_FILTERS}
            value={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Order status filter"
            mode="tablist"
          />
        </DataTableToolbar>

        {/* Table / states */}
        {isLoading ? (
          <div
            className="divide-y-2 divide-border/15"
            data-testid="payment-history-loading"
          >
            {[0, 1, 2, 3, 4].map((index) => (
              <div
                key={index}
                className="h-14 px-5 flex items-center justify-between gap-4"
              >
                <div className="h-4 w-44 rounded bg-muted animate-pulse" />
                <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                <div className="h-4 w-20 rounded bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-muted-foreground">
              Couldn&apos;t load your orders.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => void refresh()}
            >
              Retry
            </Button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div
            className="p-10 text-center space-y-3"
            data-testid="payment-history-empty"
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border-2 border-border bg-brutal-yellow-soft brutal-shadow-xs">
              <Receipt
                className="h-6 w-6 text-foreground"
                aria-hidden="true"
              />
            </div>
            <div className="space-y-1">
              <p className="font-display text-lg font-extrabold text-foreground">
                {statusFilter === "all" && !searchQuery
                  ? "No orders yet"
                  : "No matching orders"}
              </p>
              <p className="text-sm text-muted-foreground">
                {statusFilter === "all" && !searchQuery
                  ? "Your VIP purchases and payment receipts will appear here."
                  : "Try switching the status filter or clearing your search."}
              </p>
            </div>
            {statusFilter === "all" && !searchQuery ? (
              <div className="pt-1">
                <Button asChild size="sm" className="rounded-full px-5">
                  <Link href="/vip">Explore VIP Plans</Link>
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div
            className="overflow-x-auto"
            data-testid="payment-order-history-list"
          >
            <table className="w-full text-sm">
              <thead>
                <tr className={DATA_TABLE_THEAD_ROW_CLASS}>
                  <th className="px-5 py-3.5">Plan</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className={DATA_TABLE_TBODY_CLASS}>
                {filteredOrders.map((order) => (
                  <tr key={order.orderId} className={DATA_TABLE_TR_CLASS}>
                    <td className="px-5 py-4 font-bold text-foreground">
                      {order.productName}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-muted-foreground">
                      <span className="font-medium text-foreground/85">
                        {formatOrderDate(order.createdAt)}
                      </span>
                      <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                        {formatOrderTime(order.createdAt)}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap font-mono font-extrabold tabular-nums text-brand">
                      {formatMinorCurrency(order.amountMinor, order.currency)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <PaymentStatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      {order.status === "cancelled" ? (
                        <span className="font-mono text-xs text-muted-foreground">
                          —
                        </span>
                      ) : (
                        <Link
                          href={`/payments/${order.orderId}`}
                          className={`inline-flex items-center gap-1 rounded-full border-2 border-border px-3 py-1 text-xs font-extrabold brutal-shadow-xs transition-colors ${
                            order.status === "pending"
                              ? "bg-brutal-yellow text-sidebar-accent-foreground hover:bg-brutal-yellow/85"
                              : "bg-card text-foreground hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
                          }`}
                        >
                          <span>
                            {order.status === "pending"
                              ? "Complete payment"
                              : "Details"}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataTableContainer>

      {hasMore ? (
        <div className="pt-1 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoadingMore}
            onClick={() => loadMore()}
          >
            {isLoadingMore ? (
              <Loader2
                className="h-4 w-4 mr-1.5 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            Load more orders
          </Button>
        </div>
      ) : null}
    </div>
  );
}
