import type { PaymentOrderStatus } from "../types/payment.types";

export const PAYMENT_QUERY_KEYS = {
  all: ["payments"] as const,
  products: (currency?: string) =>
    ["payments", "products", currency ?? "all"] as const,
  orders: (status?: PaymentOrderStatus) =>
    ["payments", "orders", status ?? "all"] as const,
  order: (orderId: string) => ["payments", "order", orderId] as const,
  adminOrders: (filters: {
    status?: PaymentOrderStatus;
    providerOrderCode?: number;
  }) => ["payments", "admin", "orders", filters] as const,
} as const;

export const WALLET_BALANCE_MAX = 1_000_000;

export const PAYMENT_POLL_CONNECTED_MS = 10_000;
export const PAYMENT_POLL_DISCONNECTED_MS = 3_000;

export const VIETQR_BANK_NAMES: Readonly<Record<string, string>> = Object.freeze(
  {
    "970422": "MB Bank",
    "970436": "Vietcombank",
    "970407": "Techcombank",
    "970415": "VietinBank",
    "970418": "BIDV",
    "970416": "ACB",
    "970432": "VPBank",
    "970423": "TPBank",
    "970403": "Sacombank",
    "970405": "Agribank",
  },
);

export function resolveBankName(bin: string): string {
  return VIETQR_BANK_NAMES[bin] ?? `Bank BIN ${bin}`;
}

export function formatMinorCurrency(
  amountMinor: number,
  currency: string,
): string {
  const upper = currency.trim().toUpperCase();
  if (upper === "VND") {
    return `${new Intl.NumberFormat("vi-VN").format(amountMinor)} VND`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: upper,
  }).format(amountMinor / 100);
}

export function getPackTotalCoins(grantConfig: {
  coinAmount?: number;
  bonusCoins?: number;
}): { baseCoins: number; bonusCoins: number; totalCoins: number } {
  const baseCoins = Number(grantConfig.coinAmount ?? 0);
  const bonusCoins = Number(grantConfig.bonusCoins ?? 0);
  return {
    baseCoins,
    bonusCoins,
    totalCoins: baseCoins + bonusCoins,
  };
}

export function isActivePaymentOrderStatus(
  status: PaymentOrderStatus,
): boolean {
  return status === "pending" || status === "paid";
}

export const PAYMENT_STATUS_META: Readonly<
  Record<
    PaymentOrderStatus,
    { label: string; tone: "amber" | "emerald" | "rose" | "slate" | "blue" }
  >
> = Object.freeze({
  pending: { label: "Awaiting payment", tone: "amber" },
  paid: { label: "Crediting coins", tone: "blue" },
  fulfilled: { label: "Paid", tone: "emerald" },
  fulfillment_failed: { label: "Finalizing credit", tone: "amber" },
  requires_review: { label: "Under review", tone: "amber" },
  partially_refunded: { label: "Partially refunded", tone: "slate" },
  refunded: { label: "Refunded", tone: "slate" },
  cancelled: { label: "Cancelled", tone: "slate" },
  expired: { label: "Expired", tone: "rose" },
  failed: { label: "Failed", tone: "rose" },
});
