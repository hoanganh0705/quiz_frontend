// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CoinPackStoreGrid } from "../components/CoinPackStoreGrid";

import type { PaymentProduct } from "../types/payment.types";

const mockPush = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
};
const mockUsePaymentProducts = vi.fn();
const mockMutateAsync = vi.fn();
const mockEnv = { paymentsEnabled: true };

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => mockToast,
}));

vi.mock("@/shared/config/env", () => ({
  get env() {
    return mockEnv;
  },
}));

vi.mock("../hooks/usePaymentProducts", () => ({
  usePaymentProducts: () => mockUsePaymentProducts(),
}));

vi.mock("../hooks/useCreatePaymentOrder", () => ({
  useCreatePaymentOrder: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
    resetIdempotencyIntent: vi.fn(),
  }),
}));

function makeProduct(overrides: Partial<PaymentProduct> = {}): PaymentProduct {
  return {
    productId: "prod-1",
    sku: "coin_pack_starter",
    productType: "coin_pack",
    name: "Starter Pack",
    description: "Great for tipping authors.",
    currency: "VND",
    amountMinor: 20000,
    grantConfig: { coinAmount: 200, bonusCoins: 0 },
    isActive: true,
    sortOrder: 1,
    ...overrides,
  };
}

describe("CoinPackStoreGrid", () => {
  beforeEach(() => {
    mockEnv.paymentsEnabled = true;
    mockPush.mockReset();
    mockMutateAsync.mockReset();
    mockUsePaymentProducts.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("renders active packs with bonus badge and navigates to checkout on click", async () => {
    mockUsePaymentProducts.mockReturnValue({
      data: [
        makeProduct(),
        makeProduct({
          productId: "prod-2",
          sku: "coin_pack_popular",
          name: "Popular Pack",
          amountMinor: 50000,
          grantConfig: { coinAmount: 500, bonusCoins: 50 },
        }),
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mockMutateAsync.mockResolvedValue({ orderId: "order-abc-123" });

    render(<CoinPackStoreGrid currentBalance={500} />);

    expect(screen.getByTestId("coin-pack-store-section")).toBeInTheDocument();
    expect(screen.getByText("+50 bonus")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("buy-pack-btn-coin_pack_popular"));

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith("coin_pack_popular");
      expect(mockPush).toHaveBeenCalledWith("/payments/order-abc-123");
    });
  });

  it("disables packs that would exceed the 1,000,000 coin wallet cap", () => {
    mockUsePaymentProducts.mockReturnValue({
      data: [
        makeProduct({
          sku: "coin_pack_champion",
          name: "Champion Pack",
          amountMinor: 150000,
          grantConfig: { coinAmount: 1500, bonusCoins: 300 },
        }),
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    render(<CoinPackStoreGrid currentBalance={999_000} />);

    expect(
      screen.getByTestId("coin-pack-cap-warning-coin_pack_champion"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("buy-pack-btn-coin_pack_champion"),
    ).toBeDisabled();
  });

  it("hides storefront cleanly when NEXT_PUBLIC_PAYMENTS_ENABLED is false", () => {
    mockEnv.paymentsEnabled = false;
    mockUsePaymentProducts.mockReturnValue({
      data: [makeProduct()],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    const { container } = render(<CoinPackStoreGrid currentBalance={100} />);
    expect(container.firstChild).toBeNull();
  });
});
