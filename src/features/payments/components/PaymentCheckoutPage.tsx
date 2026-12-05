"use client";

import { useCallback, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Coins,
  ExternalLink,
  Loader2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import {
  formatMinorCurrency,
  getPackTotalCoins,
} from "../constants/payment.constants";
import { useCancelPaymentOrder } from "../hooks/useCancelPaymentOrder";
import { useCreatePaymentOrder } from "../hooks/useCreatePaymentOrder";
import { usePaymentOrderSync } from "../hooks/usePaymentOrderSync";

import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { VietQrCard } from "./VietQrCard";

export interface PaymentCheckoutPageProps {
  orderId: string;
}

export function PaymentCheckoutPage({
  orderId,
}: PaymentCheckoutPageProps): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const {
    data: order,
    isLoading,
    isError,
    refetch,
    isSocketConnected,
  } = usePaymentOrderSync(orderId);
  const cancelMutation = useCancelPaymentOrder(orderId);
  const createMutation = useCreatePaymentOrder();

  const handleExpired = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleCancel = useCallback(async () => {
    await cancelMutation.mutateAsync("Cancelled by user");
  }, [cancelMutation]);

  const handleBuyAgain = useCallback(async () => {
    if (!order) return;
    createMutation.resetIdempotencyIntent();
    try {
      const nextOrder = await createMutation.mutateAsync(order.productSku);
      router.push(`/payments/${nextOrder.orderId}`);
    } catch (error) {
      pushErrorToast(toast, error, "Couldn't start a new checkout");
    }
  }, [createMutation, order, router, toast]);

  // Phase 2 redirect-mode auto-handoff support (Stripe / Paddle)
  useEffect(() => {
    if (
      order?.status === "pending" &&
      order.checkout?.checkoutMode === "redirect" &&
      order.checkout.checkoutUrl
    ) {
      window.location.assign(order.checkout.checkoutUrl);
    }
  }, [order?.checkout?.checkoutMode, order?.checkout?.checkoutUrl, order?.status]);

  if (isLoading) {
    return (
      <div
        className={`${PAGE_CONTAINER_CLASS} space-y-6`}
        data-testid="payment-checkout-loading"
      >
        <div className="h-9 w-56 rounded-md bg-muted animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-96 rounded-xl bg-muted animate-pulse" />
          <div className="lg:col-span-7 h-96 rounded-xl bg-muted animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className={`${PAGE_CONTAINER_CLASS} space-y-6`}>
        <Card className="rounded-xl border bg-card p-6 space-y-4">
          <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
            <XCircle className="h-6 w-6" aria-hidden="true" />
            <h1 className="text-xl font-bold text-foreground">
              Payment order unavailable
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            We couldn&apos;t load this payment order. It may not exist or your
            session may have expired.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
            >
              <RefreshCw className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Retry
            </Button>
            <Button asChild>
              <Link href="/coins">
                <ArrowLeft className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Back to Coins
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const { totalCoins } = getPackTotalCoins(order.grantConfig);
  const formattedPrice = formatMinorCurrency(order.amountMinor, order.currency);

  return (
    <div
      className={`${PAGE_CONTAINER_CLASS} space-y-6`}
      data-testid="payment-checkout-page"
      data-order-status={order.status}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/40 pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
              {order.productName}
            </h1>
            <PaymentStatusBadge status={order.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            Order{" "}
            <span className="font-mono text-foreground">
              #{order.orderId.slice(0, 8)}
            </span>{" "}
            &middot;{" "}
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {formattedPrice}
            </span>
            {totalCoins > 0 ? (
              <>
                {" "}
                &middot;{" "}
                <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                  +{totalCoins.toLocaleString("en-US")} coins
                </span>
              </>
            ) : null}
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="rounded-md">
          <Link href="/coins">
            <ArrowLeft className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Back to Coins
          </Link>
        </Button>
      </header>

      {order.status === "pending" &&
      order.checkout &&
      order.checkout.checkoutMode === "qr_inline" ? (
        <VietQrCard
          order={order}
          checkout={order.checkout}
          isSocketConnected={isSocketConnected}
          isCancelling={cancelMutation.isPending}
          onCancel={handleCancel}
          onExpired={handleExpired}
          onSimulatedPaid={() => void refetch()}
        />
      ) : null}

      {order.status === "pending" &&
      order.checkout &&
      order.checkout.checkoutMode === "redirect" ? (
        <Card className="rounded-xl border bg-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Loader2
              className="h-5 w-5 animate-spin text-brand"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">
              Redirecting you to our secure payment provider…
            </p>
          </div>
          {order.checkout.checkoutUrl ? (
            <Button asChild>
              <a href={order.checkout.checkoutUrl}>
                <ExternalLink className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Continue to Checkout
              </a>
            </Button>
          ) : null}
        </Card>
      ) : null}

      {order.status === "paid" ? (
        <Card
          className="rounded-xl border border-sky-500/30 bg-card p-6 space-y-3"
          data-testid="payment-status-paid"
        >
          <div className="flex items-center gap-3 text-sky-600 dark:text-sky-400">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            <h2 className="text-lg font-bold text-foreground">
              Payment received — crediting your coins…
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Your bank transfer cleared. We are finalizing your wallet balance
            right now.
          </p>
        </Card>
      ) : null}

      {order.status === "fulfilled" ? (
        <Card
          className="rounded-xl border border-emerald-500/30 bg-card p-6 space-y-5"
          data-testid="payment-status-fulfilled"
        >
          <CardHeader className="p-0">
            <CardTitle className="flex items-center gap-2.5 text-lg font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              <span>Payment confirmed &amp; coins credited!</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-lg border border-border/60 bg-muted/20 p-4">
              <div>
                <p className="text-xs text-muted-foreground">Amount Paid</p>
                <p className="font-mono text-base font-bold tabular-nums text-foreground mt-0.5">
                  {formattedPrice}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Coins Credited</p>
                <p className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                  +{totalCoins.toLocaleString("en-US")}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Order Reference</p>
                <p className="font-mono text-xs text-foreground mt-1 break-all">
                  {order.orderId}
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              A confirmation receipt has also been sent to your account email.
            </p>
            <Button asChild>
              <Link href="/coins">
                <Coins className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Return to Coins Wallet
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {order.status === "fulfillment_failed" ||
      order.status === "requires_review" ? (
        <Card
          className="rounded-xl border border-amber-500/40 bg-card p-6 space-y-4"
          data-testid="payment-status-review"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="h-6 w-6 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-foreground">
                We received your payment — finalizing your credit
              </h2>
              <p className="text-sm text-muted-foreground">
                Your funds arrived safely, and our team has been notified to
                complete your coin credit. You do not need to pay again. Please
                keep your order reference{" "}
                <span className="font-mono font-semibold text-foreground">
                  {order.orderId}
                </span>{" "}
                if you reach out to support.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href="/support">Contact Support</Link>
            </Button>
            <Button asChild>
              <Link href="/coins">Back to Coins</Link>
            </Button>
          </div>
        </Card>
      ) : null}

      {order.status === "expired" ||
      order.status === "cancelled" ||
      order.status === "failed" ? (
        <Card
          className="rounded-xl border bg-card p-6 space-y-4"
          data-testid="payment-status-terminal-unpaid"
        >
          <div className="flex items-center gap-3 text-muted-foreground">
            <XCircle className="h-6 w-6" aria-hidden="true" />
            <h2 className="text-lg font-bold text-foreground">
              {order.status === "expired"
                ? "Checkout QR expired"
                : order.status === "cancelled"
                  ? "Order cancelled"
                  : "Checkout could not be completed"}
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            No coins were charged for this order. You can generate a fresh VietQR
            code anytime.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              disabled={createMutation.isPending}
              onClick={() => {
                void handleBuyAgain();
              }}
              data-testid="payment-buy-again-btn"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden="true" />
              )}
              Start New Purchase
            </Button>
            <Button asChild variant="outline">
              <Link href="/coins">Back to Coins</Link>
            </Button>
          </div>
        </Card>
      ) : null}

      {order.status === "partially_refunded" || order.status === "refunded" ? (
        <Card
          className="rounded-xl border bg-card p-6 space-y-3"
          data-testid="payment-status-refunded"
        >
          <h2 className="text-lg font-bold text-foreground">
            {order.status === "refunded"
              ? "Order fully refunded"
              : "Order partially refunded"}
          </h2>
          <p className="text-sm text-muted-foreground">
            Refunded amount:{" "}
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {formatMinorCurrency(order.refundedAmountMinor, order.currency)}
            </span>{" "}
            of{" "}
            <span className="font-mono tabular-nums text-foreground">
              {formattedPrice}
            </span>
            .
          </p>
        </Card>
      ) : null}
    </div>
  );
}
