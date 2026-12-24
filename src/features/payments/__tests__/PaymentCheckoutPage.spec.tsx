// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PaymentCheckoutPage } from "../components/PaymentCheckoutPage";

import type { ReactNode } from "react";
import type { PaymentOrderDetail } from "../types/payment.types";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
};
const mockUsePaymentOrderSync = vi.fn();
const mockCancelMutate = vi.fn();
const mockCreateMutate = vi.fn();
const mockResetIntent = vi.fn();
const mockGetPaymentOrder = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,FAKEQR"),
  },
}));

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => mockToast,
}));

vi.mock("@/lib/realtime", () => ({
  subscribeToRealtimeInvalidation: vi.fn(() => () => {}),
}));

vi.mock("../services/payments.service", () => ({
  getPaymentOrder: (...args: unknown[]) => mockGetPaymentOrder(...args),
  simulateDevPaymentWebhook: vi.fn(),
}));

vi.mock("../hooks/usePaymentOrderSync", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../hooks/usePaymentOrderSync")>();
  return {
    ...actual,
    usePaymentOrderSync: (...args: Parameters<typeof actual.usePaymentOrderSync>) =>
      mockUsePaymentOrderSync(...args),
  };
});

vi.mock("../hooks/useCancelPaymentOrder", () => ({
  useCancelPaymentOrder: () => ({
    mutateAsync: mockCancelMutate,
    isPending: false,
  }),
}));

vi.mock("../hooks/useCreatePaymentOrder", () => ({
  useCreatePaymentOrder: () => ({
    mutateAsync: mockCreateMutate,
    isPending: false,
    resetIdempotencyIntent: mockResetIntent,
  }),
}));

function makeOrder(
  overrides: Partial<PaymentOrderDetail> = {},
): PaymentOrderDetail {
  return {
    orderId: "11111111-2222-3333-4444-555555555555",
    userId: "user-1",
    productId: "prod-1",
    productSku: "vip_pass_monthly",
    productName: "VIP Pass (Monthly)",
    orderType: "subscription_pass",
    status: "pending",
    currency: "VND",
    amountMinor: 50000,
    refundedAmountMinor: 0,
    grantConfig: { durationDays: 30 },
    fulfillmentRef: null,
    failureReason: null,
    paidAt: null,
    fulfilledAt: null,
    cancelledAt: null,
    expiredAt: null,
    createdAt: "2026-12-03T10:00:00Z",
    updatedAt: "2026-12-03T10:00:00Z",
    checkout: {
      attemptId: "att-1",
      provider: "payos",
      providerOrderCode: 100042,
      checkoutMode: "qr_inline",
      checkoutUrl: "https://pay.payos.vn/web/demo",
      qrPayment: {
        qrCode: "00020101021238570010A0000007270127000697042201130381234567890",
        bin: "970422",
        accountNumber: "0381234567890",
        accountName: "QUIZHUB VN",
        amountMinor: 50000,
        currency: "VND",
        transferContent: "QH100042",
      },
      status: "pending",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    },
    ...overrides,
  };
}

describe("PaymentCheckoutPage", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockReplace.mockReset();
    mockToast.success.mockReset();
    mockToast.error.mockReset();
    mockUsePaymentOrderSync.mockReset();
    mockCreateMutate.mockReset();
    mockResetIntent.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("renders VietQR with permanent white quiet zone, copy action, and countdown expiry trigger", async () => {
    const refetch = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    mockUsePaymentOrderSync.mockReturnValue({
      data: makeOrder({
        checkout: {
          ...makeOrder().checkout!,
          expiresAt: new Date(Date.now() - 1000).toISOString(),
        },
      }),
      isLoading: false,
      isError: false,
      refetch,
      isSocketConnected: true,
    });

    render(<PaymentCheckoutPage orderId="11111111-2222-3333-4444-555555555555" />);

    const quietZone = screen.getByTestId("vietqr-quiet-zone");
    expect(quietZone.className).toContain("bg-white");
    expect(screen.getByTestId("payment-countdown")).toHaveTextContent("00:00");
    expect(refetch).toHaveBeenCalledTimes(1);

    const copyBtn = screen.getByRole("button", { name: "Copy Transfer Memo" });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("QH100042");
      expect(mockToast.success).toHaveBeenCalledWith(
        "Copied to clipboard",
        "Transfer Memo copied.",
      );
    });
  });

  it("renders live paid transition, fulfilled receipt, and reassuring requires_review banner", () => {
    mockUsePaymentOrderSync.mockReturnValue({
      data: makeOrder({ status: "paid" }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      isSocketConnected: true,
    });
    const { rerender } = render(
      <PaymentCheckoutPage orderId="11111111-2222-3333-4444-555555555555" />,
    );
    expect(screen.getByTestId("payment-status-paid")).toBeInTheDocument();

    mockUsePaymentOrderSync.mockReturnValue({
      data: makeOrder({ status: "fulfilled" }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      isSocketConnected: true,
    });
    rerender(
      <PaymentCheckoutPage orderId="11111111-2222-3333-4444-555555555555" />,
    );
    expect(screen.getByTestId("payment-status-fulfilled")).toBeInTheDocument();
    expect(screen.getByText("Payment confirmed!")).toBeInTheDocument();

    mockUsePaymentOrderSync.mockReturnValue({
      data: makeOrder({ status: "requires_review" }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      isSocketConnected: false,
    });
    rerender(
      <PaymentCheckoutPage orderId="11111111-2222-3333-4444-555555555555" />,
    );
    expect(screen.getByTestId("payment-status-review")).toHaveTextContent(
      "We received your payment",
    );
  });

  it("resets idempotency intent and creates a new order when clicking Start New Purchase on expired orders", async () => {
    mockUsePaymentOrderSync.mockReturnValue({
      data: makeOrder({ status: "expired" }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      isSocketConnected: false,
    });
    mockCreateMutate.mockResolvedValue({ orderId: "fresh-order-999" });

    render(<PaymentCheckoutPage orderId="11111111-2222-3333-4444-555555555555" />);

    fireEvent.click(screen.getByTestId("payment-buy-again-btn"));

    await waitFor(() => {
      expect(mockResetIntent).toHaveBeenCalledTimes(1);
      expect(mockCreateMutate).toHaveBeenCalledWith("vip_pass_monthly");
      expect(mockPush).toHaveBeenCalledWith("/payments/fresh-order-999");
    });
  });

  it("redirects immediately to /vip when order is cancelled", async () => {
    mockUsePaymentOrderSync.mockReturnValue({
      data: makeOrder({ status: "cancelled" }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      isSocketConnected: false,
    });

    render(<PaymentCheckoutPage orderId="11111111-2222-3333-4444-555555555555" />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/vip");
    });
    expect(screen.queryByText("Order cancelled")).not.toBeInTheDocument();
  });
});

describe("usePaymentOrderSync visibilitychange recovery", () => {
  it("triggers immediate order query invalidation when tab becomes visible", async () => {
    const actualMod = await vi.importActual<
      typeof import("../hooks/usePaymentOrderSync")
    >("../hooks/usePaymentOrderSync");
    const order = makeOrder({ status: "pending" });
    mockGetPaymentOrder.mockResolvedValue(order);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    renderHook(() => actualMod.usePaymentOrderSync(order.orderId), { wrapper });

    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });

    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["payments", "order", order.orderId],
    });
  });
});
