"use client";

import { useCallback, useEffect, useState } from "react";

import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  FlaskConical,
  Loader2,
  QrCode,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import QRCode from "qrcode";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/AlertDialog";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

import { env } from "@/shared/config/env";

import {
  formatMinorCurrency,
  resolveBankName,
} from "../constants/payment.constants";
import { simulateDevPaymentWebhook } from "../services/payments.service";

import type {
  PaymentAttemptCheckout,
  PaymentOrderDetail,
} from "../types/payment.types";

export interface VietQrCardProps {
  order: PaymentOrderDetail;
  checkout: PaymentAttemptCheckout;
  isSocketConnected: boolean;
  isCancelling: boolean;
  onCancel: () => Promise<void>;
  onExpired: () => void;
  onSimulatedPaid?: () => void;
}

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function VietQrCard({
  order,
  checkout,
  isSocketConnected,
  isCancelling,
  onCancel,
  onExpired,
  onSimulatedPaid,
}: VietQrCardProps): React.ReactElement {
  const toast = useToast();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, new Date(checkout.expiresAt).getTime() - Date.now()),
  );

  const qrPayment = checkout.qrPayment;

  useEffect(() => {
    let active = true;
    const rawQr = qrPayment?.qrCode;
    if (!rawQr) {
      setQrDataUrl(null);
      return;
    }

    setQrError(false);
    QRCode.toDataURL(rawQr, {
      margin: 2,
      width: 260,
      errorCorrectionLevel: "M",
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrError(true);
      });

    return () => {
      active = false;
    };
  }, [qrPayment?.qrCode]);

  useEffect(() => {
    const expiresAtMs = new Date(checkout.expiresAt).getTime();
    let expiredFired = false;

    const tick = () => {
      const diff = Math.max(0, expiresAtMs - Date.now());
      setRemainingMs(diff);
      if (diff === 0 && !expiredFired) {
        expiredFired = true;
        onExpired();
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [checkout.expiresAt, onExpired]);

  const handleCopy = useCallback(
    async (fieldKey: string, value: string, label: string) => {
      try {
        await navigator.clipboard.writeText(value);
        setCopiedField(fieldKey);
        toast.success("Copied to clipboard", `${label} copied.`);
        window.setTimeout(() => {
          setCopiedField((prev) => (prev === fieldKey ? null : prev));
        }, 2000);
      } catch (error) {
        pushErrorToast(toast, error, `Couldn't copy ${label.toLowerCase()}`);
      }
    },
    [toast],
  );

  const handleConfirmCancel = useCallback(async () => {
    try {
      await onCancel();
      setCancelOpen(false);
      toast.success("Order cancelled", "Your pending checkout has been closed.");
    } catch (error) {
      pushErrorToast(toast, error, "Couldn't cancel order");
    }
  }, [onCancel, toast]);

  const handleDevSimulatePaid = useCallback(async () => {
    setIsSimulating(true);
    try {
      await simulateDevPaymentWebhook({
        orderId: order.orderId,
        scenario: "paid",
      });
      toast.info("Webhook simulated", "Waiting for live settlement confirmation…");
      onSimulatedPaid?.();
    } catch (error) {
      pushErrorToast(toast, error, "Couldn't simulate webhook");
    } finally {
      setIsSimulating(false);
    }
  }, [onSimulatedPaid, order.orderId, toast]);

  const transferRows = qrPayment
    ? [
        {
          key: "bank",
          label: "Bank",
          value: resolveBankName(qrPayment.bin),
          copyable: false,
        },
        {
          key: "accountNumber",
          label: "Account Number",
          value: qrPayment.accountNumber,
          copyable: true,
        },
        {
          key: "accountName",
          label: "Account Holder",
          value: qrPayment.accountName,
          copyable: false,
        },
        {
          key: "amount",
          label: "Exact Amount",
          value: formatMinorCurrency(qrPayment.amountMinor, qrPayment.currency),
          copyValue: String(qrPayment.amountMinor),
          copyable: true,
        },
        {
          key: "transferContent",
          label: "Transfer Memo",
          value: qrPayment.transferContent,
          copyable: true,
        },
      ]
    : [];

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      data-testid="vietqr-checkout-card"
    >
      {/* Left: QR Code Panel */}
      <Card className="lg:col-span-5 rounded-xl border bg-card p-6 shadow-xs">
        <CardHeader className="p-0 pb-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <QrCode className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>Scan QR Code to Pay</span>
            </CardTitle>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-amber-800 dark:text-amber-300"
              data-testid="payment-countdown"
            >
              <Clock className="h-3 w-3" aria-hidden="true" />
              {formatCountdown(remainingMs)}
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-0 flex flex-col items-center space-y-4">
          {/* Permanent white quiet-zone container so banking cameras scan reliably in dark mode */}
          <div
            className="flex h-[284px] w-[284px] items-center justify-center rounded-xl border border-border bg-white p-3 shadow-xs"
            data-testid="vietqr-quiet-zone"
          >
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`Payment QR code for ${order.productName}`}
                className="h-[260px] w-[260px]"
              />
            ) : qrError ? (
              <p className="text-center text-xs text-slate-600 px-4">
                QR preview unavailable. Use the bank transfer details on the
                right or open the payment page directly.
              </p>
            ) : (
              <Loader2
                className="h-6 w-6 animate-spin text-slate-500"
                aria-label="Generating QR code"
              />
            )}
          </div>

          <div className="w-full space-y-2 text-center">
            <p className="text-xs text-muted-foreground">
              Open any Vietnamese banking app (Vietcombank, MB, Techcombank, ACB,
              MoMo…) and scan this QR code.
            </p>
            <p className="inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground font-mono">
              <span
                className={`h-2 w-2 rounded-full ${
                  isSocketConnected ? "bg-emerald-500" : "bg-amber-500"
                }`}
                aria-hidden="true"
              />
              {isSocketConnected
                ? "Live confirmation active"
                : "Checking payment status automatically"}
            </p>
          </div>

          {checkout.checkoutUrl ? (
            <Button
              asChild
              variant="outline"
              className="w-full rounded-md"
              data-testid="open-payos-fallback-link"
            >
              <a
                href={checkout.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-4 w-4 mr-2" aria-hidden="true" />
                Open Payment Page
              </a>
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {/* Right: Manual Transfer Details & Controls */}
      <Card className="lg:col-span-7 rounded-xl border bg-card p-6 shadow-xs space-y-5">
        <CardHeader className="p-0">
          <CardTitle className="text-base font-bold">
            Manual Bank Transfer Details
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Keep the exact transfer amount and memo unchanged so your payment is
            confirmed automatically within seconds.
          </p>
        </CardHeader>

        <CardContent className="p-0 space-y-3">
          {transferRows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/20 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{row.label}</p>
                <p className="font-mono text-sm font-semibold tabular-nums text-foreground break-all mt-0.5">
                  {row.value}
                </p>
              </div>
              {row.copyable ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="shrink-0 rounded-md"
                  onClick={() => {
                    void handleCopy(row.key, row.copyValue ?? row.value, row.label);
                  }}
                  aria-label={`Copy ${row.label}`}
                >
                  {copiedField === row.key ? (
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
              ) : null}
            </div>
          ))}

          <div className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Your order is fulfilled automatically the moment your transfer
              clears — even if you close this tab.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/50">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-rose-600 rounded-md"
              onClick={() => setCancelOpen(true)}
              disabled={isCancelling}
              data-testid="cancel-payment-order-btn"
            >
              <XCircle className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Cancel order
            </Button>

            {env.isDev && checkout.provider === "fake" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-md"
                disabled={isSimulating}
                onClick={() => {
                  void handleDevSimulatePaid();
                }}
                data-testid="dev-simulate-paid-btn"
              >
                {isSimulating ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FlaskConical className="h-4 w-4 mr-1.5" aria-hidden="true" />
                )}
                Simulate Paid Webhook (Dev)
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this payment order?</AlertDialogTitle>
            <AlertDialogDescription>
              Only cancel if you have not completed the bank transfer yet. If you
              already transferred funds, keep this page open so your order can be
              confirmed automatically.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>
              Keep waiting
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={isCancelling}
              onClick={() => {
                void handleConfirmCancel();
              }}
            >
              {isCancelling ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
              ) : null}
              Yes, cancel order
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
