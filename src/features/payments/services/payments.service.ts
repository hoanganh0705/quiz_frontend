import * as Sentry from "@sentry/nextjs";

import { customInstance, unwrapEnvelope } from "@/lib/api";

import type {
  PaymentOrderDetail,
  PaymentOrderPage,
  PaymentOrderStatus,
  PaymentOrderSummary,
  PaymentProduct,
  PaymentProductType,
  PaymentRefund,
  PaymentRefundMethod,
  ReconcileOrderResponse,
} from "../types/payment.types";

const IDEMPOTENCY_HEADER = "Idempotency-Key";

type PaymentsRequestConfig = Parameters<typeof customInstance.request>[0];

async function callPayments<T>(config: PaymentsRequestConfig): Promise<T> {
  const response = await customInstance.request<T>(config);
  return response.data as T;
}

export async function listPaymentProducts(params?: {
  currency?: string;
  type?: PaymentProductType;
}): Promise<PaymentProduct[]> {
  Sentry.addBreadcrumb({
    category: "payments:service",
    message: "payments.listProducts",
  });
  const envelope = await callPayments<{ data?: PaymentProduct[] }>({
    method: "GET",
    url: "/api/v1/payments/products",
    params: {
      ...(params?.currency ? { currency: params.currency } : {}),
      ...(params?.type ? { type: params.type } : {}),
    },
  });
  return unwrapEnvelope(envelope, "Payment products response missing data");
}

export async function createPaymentOrder(params: {
  productSku: string;
  idempotencyKey: string;
}): Promise<PaymentOrderDetail> {
  Sentry.addBreadcrumb({
    category: "payments:service",
    message: "payments.createOrder",
    data: { productSku: params.productSku },
  });
  const envelope = await callPayments<{ data?: PaymentOrderDetail }>({
    method: "POST",
    url: "/api/v1/payments/orders",
    data: { productSku: params.productSku },
    headers: { [IDEMPOTENCY_HEADER]: params.idempotencyKey },
  });
  return unwrapEnvelope(envelope, "Payment order response missing data");
}

export async function getPaymentOrder(
  orderId: string,
): Promise<PaymentOrderDetail> {
  const envelope = await callPayments<{ data?: PaymentOrderDetail }>({
    method: "GET",
    url: `/api/v1/payments/orders/${encodeURIComponent(orderId)}`,
  });
  return unwrapEnvelope(envelope, "Payment order detail missing data");
}

export async function listMyPaymentOrders(params?: {
  status?: PaymentOrderStatus;
  cursor?: string;
  limit?: number;
}): Promise<PaymentOrderPage> {
  const envelope = await callPayments<{
    data?: PaymentOrderSummary[];
    meta?: {
      pagination?: {
        nextCursor: string | null;
        hasNextPage: boolean;
        limit: number;
      };
    };
  }>({
    method: "GET",
    url: "/api/v1/payments/orders",
    params: {
      ...(params?.status ? { status: params.status } : {}),
      ...(params?.cursor ? { cursor: params.cursor } : {}),
      ...(typeof params?.limit === "number" ? { limit: params.limit } : {}),
    },
  });

  return {
    items: (envelope.data ?? []).map((item) => ({
      ...item,
      id: item.orderId,
    })),
    nextCursor: envelope.meta?.pagination?.nextCursor ?? null,
    hasNextPage: envelope.meta?.pagination?.hasNextPage ?? false,
    limit: envelope.meta?.pagination?.limit ?? params?.limit ?? 20,
  };
}

export async function cancelPaymentOrder(
  orderId: string,
  reason?: string,
): Promise<PaymentOrderSummary> {
  const envelope = await callPayments<{ data?: PaymentOrderSummary }>({
    method: "POST",
    url: `/api/v1/payments/orders/${encodeURIComponent(orderId)}/cancel`,
    data: reason ? { reason } : {},
  });
  return unwrapEnvelope(envelope, "Cancel order response missing data");
}

export async function simulateDevPaymentWebhook(params: {
  orderId: string;
  scenario?: "paid" | "amount_mismatch" | "probe";
}): Promise<{ outcome: string; orderId?: string }> {
  const envelope = await callPayments<{
    data?: { outcome: string; orderId?: string };
  }>({
    method: "POST",
    url: "/api/v1/payments/dev/simulate-webhook",
    data: params,
  });
  return unwrapEnvelope(envelope, "Simulate webhook response missing data");
}

// =============================================================================
// Admin Endpoints
// =============================================================================

export async function adminListPaymentOrders(params?: {
  status?: PaymentOrderStatus;
  userId?: string;
  providerOrderCode?: number;
  cursor?: string;
  limit?: number;
}): Promise<PaymentOrderPage> {
  const envelope = await callPayments<{
    data?: PaymentOrderSummary[];
    meta?: {
      pagination?: {
        nextCursor: string | null;
        hasNextPage: boolean;
        limit: number;
      };
    };
  }>({
    method: "GET",
    url: "/api/v1/admin/payments/orders",
    params: {
      ...(params?.status ? { status: params.status } : {}),
      ...(params?.userId ? { userId: params.userId } : {}),
      ...(typeof params?.providerOrderCode === "number"
        ? { providerOrderCode: params.providerOrderCode }
        : {}),
      ...(params?.cursor ? { cursor: params.cursor } : {}),
      ...(typeof params?.limit === "number" ? { limit: params.limit } : {}),
    },
  });

  return {
    items: (envelope.data ?? []).map((item) => ({
      ...item,
      id: item.orderId,
    })),
    nextCursor: envelope.meta?.pagination?.nextCursor ?? null,
    hasNextPage: envelope.meta?.pagination?.hasNextPage ?? false,
    limit: envelope.meta?.pagination?.limit ?? params?.limit ?? 20,
  };
}

export async function adminReconcilePaymentOrder(
  orderId: string,
): Promise<ReconcileOrderResponse> {
  const envelope = await callPayments<{ data?: ReconcileOrderResponse }>({
    method: "POST",
    url: `/api/v1/admin/payments/orders/${encodeURIComponent(orderId)}/reconcile`,
  });
  return unwrapEnvelope(envelope, "Reconcile response missing data");
}

export async function adminRetryPaymentFulfillment(
  orderId: string,
): Promise<PaymentOrderSummary> {
  const envelope = await callPayments<{ data?: PaymentOrderSummary }>({
    method: "POST",
    url: `/api/v1/admin/payments/orders/${encodeURIComponent(orderId)}/retry-fulfillment`,
  });
  return unwrapEnvelope(envelope, "Retry fulfillment response missing data");
}

export async function adminInitiatePaymentRefund(
  orderId: string,
  body: {
    amountMinor: number;
    reason: string;
    refundMethod?: PaymentRefundMethod;
    allowPartialClawback?: boolean;
  },
): Promise<PaymentRefund> {
  const envelope = await callPayments<{ data?: PaymentRefund }>({
    method: "POST",
    url: `/api/v1/admin/payments/orders/${encodeURIComponent(orderId)}/refunds`,
    data: body,
  });
  return unwrapEnvelope(envelope, "Initiate refund response missing data");
}

export async function adminCompletePaymentRefund(
  refundId: string,
  externalReference: string,
): Promise<{
  refund: PaymentRefund;
  orderStatus: PaymentOrderStatus;
  refundedAmountMinor: number;
}> {
  const envelope = await callPayments<{
    data?: {
      refund: PaymentRefund;
      orderStatus: PaymentOrderStatus;
      refundedAmountMinor: number;
    };
  }>({
    method: "POST",
    url: `/api/v1/admin/payments/refunds/${encodeURIComponent(refundId)}/complete`,
    data: { externalReference },
  });
  return unwrapEnvelope(envelope, "Complete refund response missing data");
}

export async function adminUpdatePaymentProduct(
  productId: string,
  patch: Partial<{
    name: string;
    description: string | null;
    amountMinor: number;
    isActive: boolean;
    sortOrder: number;
  }>,
): Promise<PaymentProduct> {
  const envelope = await callPayments<{ data?: PaymentProduct }>({
    method: "PATCH",
    url: `/api/v1/admin/payments/products/${encodeURIComponent(productId)}`,
    data: patch,
  });
  return unwrapEnvelope(envelope, "Update product response missing data");
}
