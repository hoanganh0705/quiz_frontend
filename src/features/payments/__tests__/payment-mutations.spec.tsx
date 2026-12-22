import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, isApiError } from "@/lib/api";

import { PAYMENT_QUERY_KEYS } from "../constants/payment.constants";
import { useCancelPaymentOrder } from "../hooks/useCancelPaymentOrder";
import { useCreatePaymentOrder } from "../hooks/useCreatePaymentOrder";

import type { ReactNode } from "react";
import type {
  PaymentOrderDetail,
  PaymentOrderSummary,
} from "../types/payment.types";

const mockCreatePaymentOrder = vi.fn();
const mockCancelPaymentOrder = vi.fn();

vi.mock("../services/payments.service", () => ({
  createPaymentOrder: (...args: unknown[]) => mockCreatePaymentOrder(...args),
  cancelPaymentOrder: (...args: unknown[]) => mockCancelPaymentOrder(...args),
}));

function makeOrderSummary(
  overrides: Partial<PaymentOrderSummary> = {},
): PaymentOrderSummary {
  return {
    orderId: "ord_123",
    userId: "user_1",
    productId: "prod_1",
    productSku: "pro_monthly",
    productName: "Pro Monthly Pass",
    orderType: "subscription_pass",
    status: "pending",
    currency: "VND",
    amountMinor: 99_000,
    refundedAmountMinor: 0,
    grantConfig: { days: 30 },
    fulfillmentRef: null,
    failureReason: null,
    paidAt: null,
    fulfilledAt: null,
    cancelledAt: null,
    expiredAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeOrderDetail(
  overrides: Partial<PaymentOrderDetail> = {},
): PaymentOrderDetail {
  return {
    ...makeOrderSummary(overrides),
    checkout: {
      attemptId: "att_1",
      provider: "payos",
      providerOrderCode: 10001,
      checkoutMode: "qr_inline",
      checkoutUrl: "https://pay.example.com/checkout/10001",
      qrPayment: null,
      status: "pending",
      expiresAt: "2026-01-01T00:15:00.000Z",
    },
    ...overrides,
  };
}

function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useCreatePaymentOrder", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();
  });

  afterEach(() => {
    cleanup();
    queryClient.clear();
    vi.restoreAllMocks();
  });

  it("reuses the same idempotency key when retrying the same SKU after a failure", async () => {
    const transientError = ApiError.fromInput({
      status: 503,
      code: "GLOBAL_INTERNAL_ERROR",
      message: "Service temporarily unavailable",
    });
    const createdOrder = makeOrderDetail({
      orderId: "ord_retry_1",
      productSku: "pro_monthly",
    });

    mockCreatePaymentOrder
      .mockRejectedValueOnce(transientError)
      .mockResolvedValueOnce(createdOrder);

    const { result } = renderHook(() => useCreatePaymentOrder(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync("pro_monthly"),
      ).rejects.toThrow("Service temporarily unavailable");
    });

    await act(async () => {
      const order = await result.current.mutateAsync("pro_monthly");
      expect(order).toEqual(createdOrder);
    });

    expect(mockCreatePaymentOrder).toHaveBeenCalledTimes(2);
    const firstCall = mockCreatePaymentOrder.mock.calls[0]?.[0] as {
      productSku: string;
      idempotencyKey: string;
    };
    const secondCall = mockCreatePaymentOrder.mock.calls[1]?.[0] as {
      productSku: string;
      idempotencyKey: string;
    };

    expect(firstCall.productSku).toBe("pro_monthly");
    expect(secondCall.productSku).toBe("pro_monthly");
    expect(firstCall.idempotencyKey).toBeTruthy();
    expect(secondCall.idempotencyKey).toBe(firstCall.idempotencyKey);
  });

  it("mints a fresh idempotency key when the SKU changes", async () => {
    mockCreatePaymentOrder
      .mockRejectedValueOnce(new Error("Transient failure"))
      .mockResolvedValueOnce(
        makeOrderDetail({ orderId: "ord_yearly", productSku: "pro_yearly" }),
      );

    const { result } = renderHook(() => useCreatePaymentOrder(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync("pro_monthly"),
      ).rejects.toThrow("Transient failure");
    });

    await act(async () => {
      await result.current.mutateAsync("pro_yearly");
    });

    expect(mockCreatePaymentOrder).toHaveBeenCalledTimes(2);
    const firstCall = mockCreatePaymentOrder.mock.calls[0]?.[0] as {
      productSku: string;
      idempotencyKey: string;
    };
    const secondCall = mockCreatePaymentOrder.mock.calls[1]?.[0] as {
      productSku: string;
      idempotencyKey: string;
    };

    expect(firstCall.productSku).toBe("pro_monthly");
    expect(secondCall.productSku).toBe("pro_yearly");
    expect(secondCall.idempotencyKey).toBeTruthy();
    expect(secondCall.idempotencyKey).not.toBe(firstCall.idempotencyKey);
  });

  it("mints a fresh idempotency key after resetIdempotencyIntent is called", async () => {
    mockCreatePaymentOrder
      .mockRejectedValueOnce(new Error("Temporary error"))
      .mockResolvedValueOnce(makeOrderDetail({ orderId: "ord_reset" }));

    const { result } = renderHook(() => useCreatePaymentOrder(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync("pro_monthly"),
      ).rejects.toThrow("Temporary error");
    });

    act(() => {
      result.current.resetIdempotencyIntent();
    });

    await act(async () => {
      await result.current.mutateAsync("pro_monthly");
    });

    expect(mockCreatePaymentOrder).toHaveBeenCalledTimes(2);
    const firstKey = (
      mockCreatePaymentOrder.mock.calls[0]?.[0] as { idempotencyKey: string }
    ).idempotencyKey;
    const secondKey = (
      mockCreatePaymentOrder.mock.calls[1]?.[0] as { idempotencyKey: string }
    ).idempotencyKey;

    expect(secondKey).toBeTruthy();
    expect(secondKey).not.toBe(firstKey);
  });

  it("mints a fresh idempotency key on a new purchase after a previous order succeeds", async () => {
    mockCreatePaymentOrder
      .mockResolvedValueOnce(makeOrderDetail({ orderId: "ord_first" }))
      .mockResolvedValueOnce(makeOrderDetail({ orderId: "ord_second" }));

    const { result } = renderHook(() => useCreatePaymentOrder(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync("pro_monthly");
    });

    await act(async () => {
      await result.current.mutateAsync("pro_monthly");
    });

    expect(mockCreatePaymentOrder).toHaveBeenCalledTimes(2);
    const firstKey = (
      mockCreatePaymentOrder.mock.calls[0]?.[0] as { idempotencyKey: string }
    ).idempotencyKey;
    const secondKey = (
      mockCreatePaymentOrder.mock.calls[1]?.[0] as { idempotencyKey: string }
    ).idempotencyKey;

    expect(secondKey).not.toBe(firstKey);
  });

  it("seeds the created order into cache and invalidates payment queries on success", async () => {
    const createdOrder = makeOrderDetail({ orderId: "ord_seeded" });
    mockCreatePaymentOrder.mockResolvedValueOnce(createdOrder);

    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const setQueryDataSpy = vi.spyOn(queryClient, "setQueryData");

    const { result } = renderHook(() => useCreatePaymentOrder(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync("pro_monthly");
    });

    expect(setQueryDataSpy).toHaveBeenCalledWith(
      PAYMENT_QUERY_KEYS.order("ord_seeded"),
      createdOrder,
    );
    expect(
      queryClient.getQueryData(PAYMENT_QUERY_KEYS.order("ord_seeded")),
    ).toEqual(createdOrder);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: PAYMENT_QUERY_KEYS.all,
    });
  });

  it("surfaces API errors and skips cache seeding or invalidation on failure", async () => {
    const apiError = ApiError.fromInput({
      status: 409,
      code: "PAYMENT_PENDING_ORDER_EXISTS",
      message: "An active payment order already exists",
    });
    mockCreatePaymentOrder.mockRejectedValueOnce(apiError);

    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const setQueryDataSpy = vi.spyOn(queryClient, "setQueryData");

    const { result } = renderHook(() => useCreatePaymentOrder(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.mutate("pro_monthly");
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(isApiError(result.current.error)).toBe(true);
    expect((result.current.error as ApiError).code).toBe(
      "PAYMENT_PENDING_ORDER_EXISTS",
    );
    expect(setQueryDataSpy).not.toHaveBeenCalled();
    expect(invalidateSpy).not.toHaveBeenCalled();
  });
});

describe("useCancelPaymentOrder", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();
  });

  afterEach(() => {
    cleanup();
    queryClient.clear();
    vi.restoreAllMocks();
  });

  it("calls cancelPaymentOrder with orderId and optional reason", async () => {
    const cancelledOrder = makeOrderSummary({
      orderId: "ord_cancel_1",
      status: "cancelled",
      cancelledAt: "2026-01-01T00:05:00.000Z",
    });
    mockCancelPaymentOrder.mockResolvedValue(cancelledOrder);

    const { result } = renderHook(() => useCancelPaymentOrder("ord_cancel_1"), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      const response = await result.current.mutateAsync("Changed my mind");
      expect(response).toEqual(cancelledOrder);
    });

    expect(mockCancelPaymentOrder).toHaveBeenCalledWith(
      "ord_cancel_1",
      "Changed my mind",
    );

    await act(async () => {
      await result.current.mutateAsync(undefined);
    });

    expect(mockCancelPaymentOrder).toHaveBeenLastCalledWith(
      "ord_cancel_1",
      undefined,
    );
  });

  it("invalidates both the specific order query and all payment queries on success", async () => {
    mockCancelPaymentOrder.mockResolvedValueOnce(
      makeOrderSummary({ orderId: "ord_cancel_2", status: "cancelled" }),
    );

    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useCancelPaymentOrder("ord_cancel_2"), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync("User cancelled");
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: PAYMENT_QUERY_KEYS.order("ord_cancel_2"),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: PAYMENT_QUERY_KEYS.all,
    });
  });

  it("exposes API errors and does not invalidate payment queries on failure", async () => {
    const apiError = ApiError.fromInput({
      status: 409,
      code: "PAYMENT_ORDER_NOT_CANCELLABLE",
      message: "Order is already paid and cannot be cancelled",
    });
    mockCancelPaymentOrder.mockRejectedValueOnce(apiError);

    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useCancelPaymentOrder("ord_paid_1"), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.mutate("Too late");
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(isApiError(result.current.error)).toBe(true);
    expect((result.current.error as ApiError).code).toBe(
      "PAYMENT_ORDER_NOT_CANCELLABLE",
    );
    expect(invalidateSpy).not.toHaveBeenCalled();
  });
});
