"use client";

import { useCallback, useEffect, useState } from "react";

import {
  Check,
  CheckCircle2,
  Copy,
  FlaskConical,
  Loader2,
  QrCode,
  RefreshCw,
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
  isRefreshing?: boolean;
  onCancel: () => Promise<void>;
  onExpired: () => void;
  onRefresh?: () => void;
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
  isCancelling,
  isRefreshing = false,
  onCancel,
  onExpired,
  onRefresh,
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
      margin: 1,
      width: 240,
      errorCorrectionLevel: "H",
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
      toast.success(
        "Order cancelled",
        "Your pending checkout has been closed.",
      );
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
      toast.info(
        "Webhook simulated",
        "Waiting for live settlement confirmation…",
      );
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
          emphasis: "default" as const,
        },
        {
          key: "accountName",
          label: "Account Holder",
          value: qrPayment.accountName,
          copyable: false,
          emphasis: "default" as const,
        },
        {
          key: "accountNumber",
          label: "Account Number",
          value: qrPayment.accountNumber,
          copyable: true,
          emphasis: "mono" as const,
        },
        {
          key: "transferContent",
          label: "Transfer Memo",
          value: qrPayment.transferContent,
          copyable: true,
          emphasis: "accent" as const,
        },
        {
          key: "amount",
          label: "Exact Amount",
          value: formatMinorCurrency(qrPayment.amountMinor, qrPayment.currency),
          copyValue: String(qrPayment.amountMinor),
          copyable: true,
          emphasis: "amount" as const,
        },
      ]
    : [];

  return (
    <div className="max-w-4xl mx-auto" data-testid="vietqr-checkout-card">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 text-foreground shadow-xs space-y-5">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground">
            <QrCode className="h-5 w-5 text-brand" aria-hidden="true" />
            <span>Automatic Payment</span>
          </div>

          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            disabled={isCancelling}
            data-testid="cancel-payment-order-btn"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-rose-600 dark:hover:text-rose-400 transition-colors disabled:opacity-50"
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cancel order</span>
          </button>
        </div>

        {/* Inner QR + Bank details panel */}
        <div className="rounded-xl border border-border/80 bg-background/60 p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-[248px_1fr] gap-6 md:gap-8 items-center">
            {/* Permanent white quiet-zone QR container */}
            <div className="flex justify-center">
              <div
                className="relative flex h-[240px] w-[240px] items-center justify-center rounded-xl border border-border/60 bg-white p-2 shadow-xs"
                data-testid="vietqr-quiet-zone"
              >
                {qrDataUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={`Payment QR code for ${order.productName}`}
                      className="h-[224px] w-[224px]"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white shadow-xs">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-7 w-7"
                          fill="none"
                        >
                          <path
                            d="M4.5 5.5L10.8 19.2C11.3 20.2 12.7 20.2 13.2 19.2L19.5 5.5C19.9 4.6 19.1 3.7 18.2 4L12.6 6.2C12.2 6.4 11.8 6.4 11.4 6.2L5.8 4C4.9 3.7 4.1 4.6 4.5 5.5Z"
                            fill="#E11D48"
                          />
                        </svg>
                      </span>
                    </div>
                  </>
                ) : qrError ? (
                  <p className="text-center text-xs text-slate-600 px-4">
                    QR preview unavailable. Use the bank transfer details on the
                    right.
                  </p>
                ) : (
                  <Loader2
                    className="h-6 w-6 animate-spin text-slate-500"
                    aria-label="Generating QR code"
                  />
                )}
              </div>
            </div>

            {/* Clean divided key-value transfer table */}
            <div className="divide-y divide-border/60">
              {transferRows.map((row) => (
                <div
                  key={row.key}
                  className="grid grid-cols-[120px_1fr] sm:grid-cols-[140px_1fr] items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="text-sm text-muted-foreground">
                    {row.label}:
                  </span>
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={
                        row.emphasis === "amount"
                          ? "font-mono text-lg font-bold tabular-nums text-brand break-all"
                          : row.emphasis === "accent"
                            ? "font-mono text-sm sm:text-base font-bold tabular-nums text-brand break-all"
                            : row.emphasis === "mono"
                              ? "font-mono text-sm sm:text-base font-semibold tabular-nums text-foreground break-all"
                              : "text-sm sm:text-base font-medium text-foreground break-words"
                      }
                    >
                      {row.value}
                    </span>
                    {row.copyable ? (
                      <button
                        type="button"
                        onClick={() => {
                          void handleCopy(
                            row.key,
                            row.copyValue ?? row.value,
                            row.label,
                          );
                        }}
                        aria-label={`Copy ${row.label}`}
                        className="shrink-0 rounded-md p-1 text-brand hover:bg-muted transition-colors"
                      >
                        {copiedField === row.key ? (
                          <Check
                            className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Status & countdown info panel */}
        <div className="rounded-xl border border-border/60 bg-muted/40 p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-brand mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-sm">
              <p className="font-medium text-foreground">
                Please complete payment within:{" "}
                <span
                  className="font-mono text-base font-bold tabular-nums text-foreground"
                  data-testid="payment-countdown"
                >
                  {formatCountdown(remainingMs)}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                After this time the order will expire automatically and cannot
                be confirmed.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-sm">
              <p className="font-medium text-foreground">
                Automatic verification
              </p>
              <p className="text-xs text-muted-foreground">
                Your VIP pass is activated automatically within seconds once
                your transfer clears.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom centered action bar */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button
            type="button"
            onClick={() => onRefresh?.()}
            disabled={isRefreshing}
            data-testid="payment-check-status-btn"
            className="rounded-xl px-6"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Check Payment Status
          </Button>

          {env.isDev && checkout.provider === "fake" ? (
            <Button
              type="button"
              variant="outline"
              disabled={isSimulating}
              onClick={() => {
                void handleDevSimulatePaid();
              }}
              data-testid="dev-simulate-paid-btn"
              className="rounded-xl"
            >
              {isSimulating ? (
                <Loader2
                  className="h-4 w-4 mr-2 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <FlaskConical className="h-4 w-4 mr-2" aria-hidden="true" />
              )}
              Simulate Paid Webhook (Dev)
            </Button>
          ) : null}
        </div>
      </div>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this payment order?</AlertDialogTitle>
            <AlertDialogDescription>
              Only cancel if you have not completed the bank transfer yet. If
              you already transferred funds, keep this page open so your order
              can be confirmed automatically.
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
                <Loader2
                  className="h-4 w-4 mr-1.5 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              Yes, cancel order
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
