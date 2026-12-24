"use client";

import { useCallback, useState } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  Loader2,
  RefreshCw,
  RotateCcw,
  Undo2,
} from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import {
  PAYMENT_QUERY_KEYS,
  PaymentStatusBadge,
  adminCompletePaymentRefund,
  adminInitiatePaymentRefund,
  adminListPaymentOrders,
  adminReconcilePaymentOrder,
  adminRetryPaymentFulfillment,
  formatMinorCurrency,
} from "@/features/payments";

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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import type {
  PaymentOrderStatus,
  PaymentOrderSummary,
  PaymentRefund,
} from "@/features/payments";

type PaymentFilterValue = "all" | PaymentOrderStatus;

const STATUS_FILTERS: ReadonlyArray<{
  label: string;
  value: PaymentFilterValue;
}> = [
  { label: "All", value: "all" },
  { label: "Requires Review", value: "requires_review" },
  { label: "Fulfillment Failed", value: "fulfillment_failed" },
  { label: "Pending", value: "pending" },
  { label: "Fulfilled", value: "fulfilled" },
  { label: "Refunded", value: "refunded" },
];

export function AdminPaymentsPage(): React.ReactElement {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<PaymentFilterValue>("all");
  const [orderCodeSearch, setOrderCodeSearch] = useState<string>("");
  const [refundOrder, setRefundOrder] = useState<PaymentOrderSummary | null>(
    null,
  );
  const [refundAmount, setRefundAmount] = useState<string>("");
  const [refundReason, setRefundReason] = useState<string>("");
  const [activeRefund, setActiveRefund] = useState<PaymentRefund | null>(null);
  const [bankReference, setBankReference] = useState<string>("");

  const activeStatusParam: PaymentOrderStatus | undefined =
    statusFilter === "all" ? undefined : statusFilter;

  const parsedOrderCode =
    orderCodeSearch.trim().length > 0 && /^\d+$/.test(orderCodeSearch.trim())
      ? Number(orderCodeSearch.trim())
      : undefined;

  const ordersQuery = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.adminOrders({
      status: activeStatusParam,
      providerOrderCode: parsedOrderCode,
    }),
    queryFn: () =>
      adminListPaymentOrders({
        status: activeStatusParam,
        providerOrderCode: parsedOrderCode,
        limit: 30,
      }),
  });

  const invalidateOrders = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: PAYMENT_QUERY_KEYS.all });
  }, [queryClient]);

  const reconcileMutation = useMutation({
    mutationFn: (orderId: string) => adminReconcilePaymentOrder(orderId),
    onSuccess: (res) => {
      toast.success(
        "Order synced with gateway",
        `Gateway status: ${res.providerStatus} (${res.settlementOutcome}).`,
      );
      invalidateOrders();
    },
    onError: (err) => {
      pushErrorToast(toast, err, "Couldn't sync order with gateway");
    },
  });

  const retryFulfillmentMutation = useMutation({
    mutationFn: (orderId: string) => adminRetryPaymentFulfillment(orderId),
    onSuccess: () => {
      toast.success("Fulfillment completed", "Order was fulfilled for the user.");
      invalidateOrders();
    },
    onError: (err) => {
      pushErrorToast(toast, err, "Couldn't retry fulfillment");
    },
  });

  const initiateRefundMutation = useMutation({
    mutationFn: (params: {
      orderId: string;
      amountMinor: number;
      reason: string;
    }) =>
      adminInitiatePaymentRefund(params.orderId, {
        amountMinor: params.amountMinor,
        reason: params.reason,
        refundMethod: "manual_bank_transfer",
      }),
    onSuccess: (refund) => {
      setActiveRefund(refund);
      toast.success(
        "Refund initiated",
        "Send the bank transfer, then record the reference below to complete.",
      );
      invalidateOrders();
    },
    onError: (err) => {
      pushErrorToast(toast, err, "Couldn't initiate refund");
    },
  });

  const completeRefundMutation = useMutation({
    mutationFn: (params: { refundId: string; externalReference: string }) =>
      adminCompletePaymentRefund(params.refundId, params.externalReference),
    onSuccess: () => {
      toast.success("Refund marked completed", "Receipt email has been queued.");
      setRefundOrder(null);
      setActiveRefund(null);
      setBankReference("");
      invalidateOrders();
    },
    onError: (err) => {
      pushErrorToast(toast, err, "Couldn't complete refund");
    },
  });

  const openRefundDialog = (order: PaymentOrderSummary) => {
    const remaining = Math.max(0, order.amountMinor - order.refundedAmountMinor);
    setRefundOrder(order);
    setRefundAmount(String(remaining));
    setRefundReason("");
    setActiveRefund(null);
    setBankReference("");
  };

  const orders = ordersQuery.data?.items ?? [];

  const previewRefundMinor = Number(refundAmount) || 0;

  return (
    <div
      className={`${PAGE_CONTAINER_CLASS} space-y-6`}
      data-testid="admin-payments-page"
    >
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
            <CreditCard className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
              Payments &amp; Reconciliation
            </h1>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => void ordersQuery.refetch()}
        >
          <RefreshCw className="h-4 w-4 mr-1.5" aria-hidden="true" />
          Refresh
        </Button>
      </header>

      <DataTableContainer>
        <DataTableToolbar>
          <DataTableFilterPills
            options={STATUS_FILTERS}
            value={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Filter by order status"
          />
          <DataTableSearchInput
            value={orderCodeSearch}
            onChange={setOrderCodeSearch}
            placeholder="Search PayOS orderCode…"
            ariaLabel="Search by PayOS numeric orderCode"
          />
        </DataTableToolbar>

        {ordersQuery.isLoading ? (
          <div className="divide-y-2 divide-border/15">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="space-y-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3.5 w-60" />
                </div>
                <Skeleton className="h-8 w-28 rounded-full" />
              </div>
            ))}
          </div>
        ) : ordersQuery.isError ? (
          <AdminErrorState
            error={
              ordersQuery.error instanceof Error
                ? ordersQuery.error
                : new Error("Couldn't load payment orders.")
            }
            title="Couldn't load payment orders"
            retryText="Retry"
            onRetry={() => void ordersQuery.refetch()}
            className="p-6"
          />
        ) : orders.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm font-medium text-muted-foreground">
            No payment orders match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className={DATA_TABLE_THEAD_ROW_CLASS}>
                  <th scope="col" className="px-5 py-3">
                    Order / Plan
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className={DATA_TABLE_TBODY_CLASS}>
                {orders.map((order) => {
                  const canRetry =
                    order.status === "fulfillment_failed" ||
                    order.status === "requires_review";
                  const canRefund =
                    order.status === "fulfilled" ||
                    order.status === "partially_refunded" ||
                    order.status === "fulfillment_failed" ||
                    order.status === "requires_review";

                  return (
                    <tr key={order.orderId} className={DATA_TABLE_TR_CLASS}>
                      <td className="px-5 py-4 align-top">
                        <div className="space-y-1 min-w-[200px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-foreground">
                              {order.productName}
                            </span>
                            <span className="font-mono text-xs text-muted-foreground">
                              #{order.orderId.slice(0, 8)}
                            </span>
                          </div>
                          <p className="font-mono text-xs text-muted-foreground">
                            User: {order.userId.slice(0, 8)}
                          </p>
                          {order.failureReason ? (
                            <p className="mt-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-mono text-xs text-amber-800 dark:text-amber-300 max-w-md break-words">
                              Reason: {order.failureReason}
                            </p>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top whitespace-nowrap">
                        <span className="font-mono text-sm font-extrabold tabular-nums text-brand">
                          {formatMinorCurrency(
                            order.amountMinor,
                            order.currency,
                          )}
                        </span>
                        {order.refundedAmountMinor > 0 ? (
                          <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                            Refunded:{" "}
                            {formatMinorCurrency(
                              order.refundedAmountMinor,
                              order.currency,
                            )}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-4 align-top whitespace-nowrap font-mono text-xs tabular-nums text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString()}
                      </td>

                      <td className="px-4 py-4 align-top whitespace-nowrap">
                        <PaymentStatusBadge status={order.status} />
                      </td>

                      <td className="px-5 py-4 align-top text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="rounded-full h-8 px-3 text-xs"
                            disabled={reconcileMutation.isPending}
                            onClick={() =>
                              reconcileMutation.mutate(order.orderId)
                            }
                          >
                            <RefreshCw
                              className="h-3.5 w-3.5 mr-1"
                              aria-hidden="true"
                            />
                            Sync PayOS
                          </Button>

                          {canRetry ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="rounded-full h-8 px-3 text-xs"
                              disabled={retryFulfillmentMutation.isPending}
                              onClick={() =>
                                retryFulfillmentMutation.mutate(order.orderId)
                              }
                            >
                              <RotateCcw
                                className="h-3.5 w-3.5 mr-1"
                                aria-hidden="true"
                              />
                              Retry Fulfillment
                            </Button>
                          ) : null}

                          {canRefund ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="rounded-full h-8 px-3 text-xs"
                              onClick={() => openRefundDialog(order)}
                            >
                              <Undo2
                                className="h-3.5 w-3.5 mr-1"
                                aria-hidden="true"
                              />
                              Refund
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DataTableContainer>

      <Dialog
        open={refundOrder !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRefundOrder(null);
            setActiveRefund(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {activeRefund
                ? "Complete Bank Transfer Refund"
                : "Initiate Payment Refund"}
            </DialogTitle>
            <DialogDescription>
              {refundOrder
                ? `Order #${refundOrder.orderId.slice(0, 8)} · ${formatMinorCurrency(refundOrder.amountMinor, refundOrder.currency)}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {refundOrder && !activeRefund ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="refund-amount-input">
                  Refund Amount ({refundOrder.currency})
                </Label>
                <Input
                  id="refund-amount-input"
                  type="number"
                  min={1}
                  max={refundOrder.amountMinor - refundOrder.refundedAmountMinor}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="refund-reason-input">Audit Reason</Label>
                <Textarea
                  id="refund-reason-input"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Explain why this refund is being issued…"
                  rows={3}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRefundOrder(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={
                    initiateRefundMutation.isPending ||
                    previewRefundMinor <= 0 ||
                    refundReason.trim().length === 0
                  }
                  onClick={() =>
                    initiateRefundMutation.mutate({
                      orderId: refundOrder.orderId,
                      amountMinor: previewRefundMinor,
                      reason: refundReason.trim(),
                    })
                  }
                >
                  {initiateRefundMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  Initiate Refund
                </Button>
              </DialogFooter>
            </div>
          ) : null}

          {activeRefund ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs space-y-1 font-mono">
                <p>Refund ID: {activeRefund.refundId}</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bank-ref-input">
                  Manual Bank Transfer Reference
                </Label>
                <Input
                  id="bank-ref-input"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  placeholder="e.g. VCB-FT26338000123"
                  className="font-mono"
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setRefundOrder(null);
                    setActiveRefund(null);
                  }}
                >
                  Finish Later
                </Button>
                <Button
                  type="button"
                  disabled={
                    completeRefundMutation.isPending ||
                    bankReference.trim().length === 0
                  }
                  onClick={() =>
                    completeRefundMutation.mutate({
                      refundId: activeRefund.refundId,
                      externalReference: bankReference.trim(),
                    })
                  }
                >
                  {completeRefundMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  Mark Bank Payout Completed
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
