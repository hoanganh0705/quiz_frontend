"use client";

import {
  DataTableStatusPill,
  type DataTableStatusTone,
} from "@/components/ui/DataTableShell";

import { PAYMENT_STATUS_META } from "../constants/payment.constants";

import type { PaymentOrderStatus } from "../types/payment.types";

export interface PaymentStatusBadgeProps {
  status: PaymentOrderStatus;
}

const TONE_MAP: Readonly<Record<string, DataTableStatusTone>> = {
  amber: "yellow",
  emerald: "emerald",
  rose: "rose",
  blue: "cyan",
  slate: "muted",
};

export function PaymentStatusBadge({
  status,
}: PaymentStatusBadgeProps): React.ReactElement {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <DataTableStatusPill
      tone={TONE_MAP[meta.tone] ?? "muted"}
      data-testid="payment-status-badge"
      data-status={status}
    >
      {meta.label}
    </DataTableStatusPill>
  );
}
