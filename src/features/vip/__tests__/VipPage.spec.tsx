import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { VipAvatarRing } from "../components/VipAvatarRing";
import { VipPage } from "../components/VipPage";
import { VipUpgradeDialog } from "../components/VipUpgradeDialog";

import type { PaymentProduct } from "@/features/payments";
import type { VipStatus, VipUpgradeTrigger } from "../types/vip.types";

const mockPush = vi.fn();
const mockToast = {
  push: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
};
const mockMutateAsync = vi.fn();
const mockResetIdempotencyIntent = vi.fn();

let mockVipData: VipStatus | undefined;
let mockProductsData: PaymentProduct[] | undefined;
let mockProductsLoading = false;
let mockProductsError = false;

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => mockToast,
}));

vi.mock("@/features/users/store/user-store", () => ({
  useUser: () => ({
    userId: "u-1",
    username: "anhnguyen",
    displayName: "Anh Nguyen",
    avatarUrl: null,
    isVip: Boolean(mockVipData?.isVip),
  }),
}));

vi.mock("../hooks/useVipStatus", () => ({
  useVipStatus: () => ({
    data: mockVipData,
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("@/features/payments", async () => {
  const actual = await vi.importActual<typeof import("@/features/payments")>(
    "@/features/payments",
  );
  return {
    ...actual,
    usePaymentProducts: () => ({
      data: mockProductsData,
      isLoading: mockProductsLoading,
      isError: mockProductsError,
      refetch: vi.fn(),
    }),
    useCreatePaymentOrder: () => ({
      mutateAsync: mockMutateAsync,
      resetIdempotencyIntent: mockResetIdempotencyIntent,
      isPending: false,
    }),
    PaymentOrderHistoryList: () => (
      <div data-testid="payment-order-history-stub" />
    ),
  };
});

const SAMPLE_PRODUCTS: PaymentProduct[] = [
  {
    productId: "p-365",
    sku: "vip_pass_365d_vnd",
    name: "VIP Pass — 365 Days",
    description: "Full year of QuizHub VIP perks.",
    productType: "subscription_pass",
    currency: "VND",
    amountMinor: 89000,
    grantConfig: { durationDays: 365 },
    isActive: true,
    sortOrder: 3,
  },
  {
    productId: "p-30",
    sku: "vip_pass_30d_vnd",
    name: "VIP Pass — 30 Days",
    description: "Try QuizHub VIP for a month.",
    productType: "subscription_pass",
    currency: "VND",
    amountMinor: 10000,
    grantConfig: { durationDays: 30 },
    isActive: true,
    sortOrder: 1,
  },
  {
    productId: "p-90",
    sku: "vip_pass_90d_vnd",
    name: "VIP Pass — 90 Days",
    description: "Most popular prepaid pass.",
    productType: "subscription_pass",
    currency: "VND",
    amountMinor: 25000,
    grantConfig: { durationDays: 90 },
    isActive: true,
    sortOrder: 2,
  },
  {
    productId: "p-canary",
    sku: "vip_pass_canary_vnd",
    name: "VIP Pass — Canary",
    description: "Hidden canary SKU.",
    productType: "subscription_pass",
    currency: "VND",
    amountMinor: 2000,
    grantConfig: { durationDays: 1 },
    isActive: false,
    sortOrder: 99,
  },
];

describe("VipAvatarRing", () => {
  it("wraps children with .vip-avatar-ring when isVip is true", () => {
    render(
      <VipAvatarRing isVip size="md">
        <span data-testid="inner-avatar">AN</span>
      </VipAvatarRing>,
    );

    const ring = screen.getByTestId("vip-avatar-ring");
    expect(ring).toHaveClass("vip-avatar-ring");
    expect(screen.getByTestId("inner-avatar")).toBeInTheDocument();
  });

  it("renders children unwrapped without .vip-avatar-ring when isVip is false", () => {
    render(
      <VipAvatarRing isVip={false} size="md">
        <span data-testid="inner-avatar">AN</span>
      </VipAvatarRing>,
    );

    expect(screen.queryByTestId("vip-avatar-ring")).not.toBeInTheDocument();
    expect(screen.getByTestId("inner-avatar")).toBeInTheDocument();
  });
});

describe("VipUpgradeDialog", () => {
  const cases: Array<{ trigger: VipUpgradeTrigger; heading: string }> = [
    {
      trigger: "large-room",
      heading: "Host up to 100 players with VIP",
    },
    {
      trigger: "bookmark-collections",
      heading: "Unlock unlimited bookmark collections",
    },
    {
      trigger: "attempt-history",
      heading: "Unlock full lifetime attempt history",
    },
    {
      trigger: "practice-missed",
      heading: "Practice Missed Questions with VIP",
    },
  ];

  it.each(cases)(
    "renders contextual copy and /vip CTA for trigger=$trigger",
    ({ trigger, heading }) => {
      render(
        <VipUpgradeDialog open onOpenChange={vi.fn()} trigger={trigger} />,
      );

      expect(screen.getByText(heading)).toBeInTheDocument();
      const cta = screen.getByRole("link", { name: /View VIP Passes/i });
      expect(cta).toHaveAttribute("href", "/vip");
    },
  );
});

describe("VipPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockVipData = {
      tier: "free",
      isVip: false,
      vipExpiresAt: null,
      daysRemaining: 0,
      limits: {
        maxLiveRoomPlayers: 30,
        maxBookmarkCollections: 3,
        attemptHistoryWindowDays: 30,
        canPracticeMissedQuestions: false,
      },
      grants: [],
    };
    mockProductsData = SAMPLE_PRODUCTS;
    mockProductsLoading = false;
    mockProductsError = false;
  });

  it("renders the 3 active VND passes in sortOrder and hides inactive canary SKU", () => {
    render(<VipPage />);

    expect(screen.getByTestId("vip-pass-card-vip_pass_30d_vnd")).toBeInTheDocument();
    expect(screen.getByTestId("vip-pass-card-vip_pass_90d_vnd")).toBeInTheDocument();
    expect(screen.getByTestId("vip-pass-card-vip_pass_365d_vnd")).toBeInTheDocument();
    expect(
      screen.queryByTestId("vip-pass-card-vip_pass_canary_vnd"),
    ).not.toBeInTheDocument();

    expect(screen.getByText("Most Popular")).toBeInTheDocument();
    expect(screen.getByText("Best Value")).toBeInTheDocument();
    expect(screen.queryByTestId("vip-active-card")).not.toBeInTheDocument();
  });

  it("renders active VIP card with days remaining and Google-style avatar ring when VIP is active", () => {
    mockVipData = {
      tier: "vip",
      isVip: true,
      vipExpiresAt: "2027-03-18T00:00:00.000Z",
      daysRemaining: 90,
      limits: {
        maxLiveRoomPlayers: 100,
        maxBookmarkCollections: null,
        attemptHistoryWindowDays: null,
        canPracticeMissedQuestions: true,
      },
      grants: [],
    };

    render(<VipPage />);

    const activeCard = screen.getByTestId("vip-active-card");
    expect(activeCard).toBeInTheDocument();
    expect(activeCard).toHaveTextContent("VIP Pass Active");
    expect(activeCard).toHaveTextContent("90");
    expect(screen.getByTestId("vip-avatar-ring")).toHaveClass("vip-avatar-ring");
  });

  it("creates a PayOS order and navigates to /payments/[orderId] when clicking buy", async () => {
    mockMutateAsync.mockResolvedValueOnce({ orderId: "ord-123" });

    render(<VipPage />);

    fireEvent.click(screen.getByTestId("buy-vip-btn-vip_pass_90d_vnd"));

    await waitFor(() => {
      expect(mockResetIdempotencyIntent).toHaveBeenCalledTimes(1);
      expect(mockMutateAsync).toHaveBeenCalledWith("vip_pass_90d_vnd");
      expect(mockPush).toHaveBeenCalledWith("/payments/ord-123");
    });
  });

  it("shows an error toast when checkout creation fails", async () => {
    mockMutateAsync.mockRejectedValueOnce(new Error("PayOS unavailable"));

    render(<VipPage />);

    fireEvent.click(screen.getByTestId("buy-vip-btn-vip_pass_30d_vnd"));

    await waitFor(() => {
      expect(mockToast.push).toHaveBeenCalled();
    });
  });
});
