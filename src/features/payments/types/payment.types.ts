import type { CursorPage } from "@/lib/api/use-cursor-paginated.types";

export type PaymentProvider = "payos" | "stripe" | "paddle" | "fake";

export type PaymentProductType = "coin_pack" | "subscription_pass";

export type PaymentCheckoutMode = "qr_inline" | "redirect";

export type PaymentOrderStatus =
  | "pending"
  | "paid"
  | "fulfilled"
  | "fulfillment_failed"
  | "partially_refunded"
  | "refunded"
  | "cancelled"
  | "expired"
  | "failed"
  | "requires_review";

export type PaymentAttemptStatus =
  | "initiated"
  | "pending"
  | "succeeded"
  | "late_succeeded"
  | "failed"
  | "cancelled"
  | "expired"
  | "amount_mismatch";

export type PaymentRefundMethod =
  | "manual_bank_transfer"
  | "provider_api"
  | "coin_credit";

export type PaymentRefundStatus =
  | "requested"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled";

export interface PaymentProduct {
  productId: string;
  sku: string;
  productType: PaymentProductType;
  name: string;
  description: string | null;
  currency: string;
  amountMinor: number;
  grantConfig: {
    coinAmount?: number;
    bonusCoins?: number;
    [key: string]: unknown;
  };
  isActive: boolean;
  sortOrder: number;
}

export interface QrPaymentDetails {
  qrCode: string;
  bin: string;
  accountNumber: string;
  accountName: string;
  amountMinor: number;
  currency: string;
  transferContent: string;
}

export interface PaymentAttemptCheckout {
  attemptId: string;
  provider: PaymentProvider;
  providerOrderCode: number | null;
  checkoutMode: PaymentCheckoutMode;
  checkoutUrl: string | null;
  qrPayment: QrPaymentDetails | null;
  status: PaymentAttemptStatus;
  expiresAt: string;
}

export interface PaymentOrderSummary {
  orderId: string;
  userId: string;
  productId: string;
  productSku: string;
  productName: string;
  orderType: PaymentProductType;
  status: PaymentOrderStatus;
  currency: string;
  amountMinor: number;
  refundedAmountMinor: number;
  grantConfig: {
    coinAmount?: number;
    bonusCoins?: number;
    [key: string]: unknown;
  };
  fulfillmentRef: string | null;
  failureReason: string | null;
  paidAt: string | null;
  fulfilledAt: string | null;
  cancelledAt: string | null;
  expiredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentOrderDetail extends PaymentOrderSummary {
  checkout: PaymentAttemptCheckout | null;
}

export type PaymentOrderWithId = PaymentOrderSummary & { readonly id: string };

export type PaymentOrderPage = CursorPage<PaymentOrderWithId>;

export interface PaymentRefund {
  refundId: string;
  orderId: string;
  attemptId: string;
  currency: string;
  amountMinor: number;
  refundMethod: PaymentRefundMethod;
  status: PaymentRefundStatus;
  reason: string;
  externalReference: string | null;
  coinClawbackTxId: string | null;
  clawbackCoins: number;
  unrecoveredCoins: number;
  initiatedByUserId: string;
  completedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface ReconcileOrderResponse {
  orderId: string;
  attemptId: string;
  providerStatus: string;
  settlementOutcome: string;
}
