"use client";

import { PAYMENT_STATUS_META } from "../constants/payment.constants";

import type { PaymentOrderStatus } from "../types/payment.types";

export interface PaymentStatusBadgeProps {
  status: PaymentOrderStatus;
}

const TONE_CLASSES = {
  amber:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  emerald:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  rose: "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300",
  blue: "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  slate: "border-border bg-muted/60 text-muted-foreground",
} as const;

export function PaymentStatusBadge({
  status,
}: PaymentStatusBadgeProps): React.ReactElement {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${TONE_CLASSES[meta.tone]}`}
      data-testid="payment-status-badge"
      data-status={status}
    >
      {meta.label}
    </span>
  );
}
