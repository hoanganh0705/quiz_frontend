"use client";

import { useCallback, useState } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Undo2,
} from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import {
  PAYMENT_QUERY_KEYS,
  PaymentStatusBadge,
  adminCompletePaymentRefund,
  adminInitiatePaymentRefund,
  adminListPaymentOrders,
  adminReconcilePaymentOrder,
  adminRetryPaymentFulfillment,
  formatMinorCurrency,
  getPackTotalCoins,
} from "@/features/payments";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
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
import { Textarea } from "@/components/ui/Textarea";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import type {
  PaymentOrderStatus,
  PaymentOrderSummary,
  PaymentRefund,
} from "@/features/payments";

const STATUS_FILTERS: ReadonlyArray<{
  label: string;
  value: PaymentOrderStatus | undefined;
}> = [
  { label: "All", value: undefined },
  { label: "Requires Review", value: "requires_review" },
  { label: "Fulfillment Failed", value: "fulfillment_failed" },
  { label: "Pending", value: "pending" },
  { label: "Fulfilled", value: "fulfilled" },
  { label: "Refunded", value: "refunded" },
];

export function AdminPaymentsPage(): React.ReactElement {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<
    PaymentOrderStatus | undefined
  >(undefined);
  const [orderCodeSearch, setOrderCodeSearch] = useState<string>("");
  const [refundOrder, setRefundOrder] = useState<PaymentOrderSummary | null>(
    null,
  );
  const [refundAmount, setRefundAmount] = useState<string>("");
  const [refundReason, setRefundReason] = useState<string>("");
  const [allowPartialClawback, setAllowPartialClawback] =
    useState<boolean>(false);
  const [activeRefund, setActiveRefund] = useState<PaymentRefund | null>(null);
  const [bankReference, setBankReference] = useState<string>("");

  const parsedOrderCode =
    orderCodeSearch.trim().length > 0 && /^\d+$/.test(orderCodeSearch.trim())
      ? Number(orderCodeSearch.trim())
      : undefined;

  const ordersQuery = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.adminOrders({
      status: statusFilter,
      providerOrderCode: parsedOrderCode,
    }),
    queryFn: () =>
      adminListPaymentOrders({
        status: statusFilter,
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
      toast.success("Fulfillment completed", "Coins were credited to user.");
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
      allowPartialClawback: boolean;
    }) =>
      adminInitiatePaymentRefund(params.orderId, {
        amountMinor: params.amountMinor,
        reason: params.reason,
        refundMethod: "manual_bank_transfer",
        allowPartialClawback: params.allowPartialClawback,
      }),
    onSuccess: (refund) => {
      setActiveRefund(refund);
      toast.success(
        "Refund initiated & coins clawed back",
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
    setAllowPartialClawback(false);
    setActiveRefund(null);
    setBankReference("");
  };

  const orders = ordersQuery.data?.items ?? [];

  const previewRefundMinor = Number(refundAmount) || 0;
  const previewClawbackCoins = refundOrder
    ? Math.floor(
        (getPackTotalCoins(refundOrder.grantConfig).totalCoins *
          Math.min(previewRefundMinor, refundOrder.amountMinor)) /
          Math.max(1, refundOrder.amountMinor),
      )
    : 0;

  return (
    <div
      className={`${PAGE_CONTAINER_CLASS} space-y-6`}
      data-testid="admin-payments-page"
    >
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
              Payments &amp; Reconciliation
            </h1>
            <p className="text-sm text-muted-foreground">
              Inspect VietQR orders, sync missed webhooks with PayOS, and manage
              audited refunds.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void ordersQuery.refetch()}
        >
          <RefreshCw className="h-4 w-4 mr-1.5" aria-hidden="true" />
          Refresh
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by order status">
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter.value;
            return (
              <Button
                key={filter.label}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                className="rounded-full"
                onClick={() => setStatusFilter(filter.value)}
              >
                {filter.label}
              </Button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            value={orderCodeSearch}
            onChange={(e) => setOrderCodeSearch(e.target.value)}
            placeholder="Search PayOS orderCode…"
            className="pl-9 font-mono text-xs"
            aria-label="Search by PayOS numeric orderCode"
          />
        </div>
      </div>

      {ordersQuery.isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-16 rounded-xl border bg-muted/40 animate-pulse"
            />
          ))}
        </div>
      ) : ordersQuery.isError ? (
        <Card className="rounded-xl border bg-card p-6 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load payment orders.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void ordersQuery.refetch()}
          >
            Retry
          </Button>
        </Card>
      ) : orders.length === 0 ? (
        <Card className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          No payment orders match the current filter.
        </Card>
      ) : (
        <div className="space-y-3">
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
              <Card
                key={order.orderId}
                className="rounded-xl border bg-card p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      #{order.orderId.slice(0, 8)}
                    </span>
                    <PaymentStatusBadge status={order.status} />
                    <span className="text-sm font-medium text-foreground">
                      {order.productName}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground font-mono">
                    User: {order.userId.slice(0, 8)} &middot;{" "}
                    {formatMinorCurrency(order.amountMinor, order.currency)}
                    {order.refundedAmountMinor > 0
                      ? ` (Refunded: ${formatMinorCurrency(order.refundedAmountMinor, order.currency)})`
                      : ""}
                    {" · "}
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                  {order.failureReason ? (
                    <p className="text-xs text-amber-700 dark:text-amber-400 font-mono">
                      Reason: {order.failureReason}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={reconcileMutation.isPending}
                    onClick={() => reconcileMutation.mutate(order.orderId)}
                  >
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    Sync PayOS
                  </Button>

                  {canRetry ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={retryFulfillmentMutation.isPending}
                      onClick={() =>
                        retryFulfillmentMutation.mutate(order.orderId)
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                      Retry Credit
                    </Button>
                  ) : null}

                  {canRefund ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openRefundDialog(order)}
                    >
                      <Undo2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                      Refund
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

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
                <p className="text-xs text-muted-foreground font-mono">
                  Estimated coin clawback: -{previewClawbackCoins.toLocaleString("en-US")} coins
                </p>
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

              <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowPartialClawback}
                  onChange={(e) => setAllowPartialClawback(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Allow partial coin clawback if user already spent coins (claws
                  back available balance down to 0 and records deficit in audit
                  log).
                </span>
              </label>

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
                      allowPartialClawback,
                    })
                  }
                >
                  {initiateRefundMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  Initiate Refund &amp; Clawback
                </Button>
              </DialogFooter>
            </div>
          ) : null}

          {activeRefund ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs space-y-1 font-mono">
                <p>Refund ID: {activeRefund.refundId}</p>
                <p>Clawed back: -{activeRefund.clawbackCoins} coins</p>
                {activeRefund.unrecoveredCoins > 0 ? (
                  <p className="text-amber-700 dark:text-amber-400">
                    Unrecovered deficit: {activeRefund.unrecoveredCoins} coins
                  </p>
                ) : null}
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
