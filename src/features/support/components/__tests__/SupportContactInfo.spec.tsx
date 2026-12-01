import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useSupportInfo } from "@/features/support/hooks/useSupportInfo";
import { SupportContactInfo } from "@/features/support/components/SupportContactInfo";

vi.mock("@/features/support/hooks/useSupportInfo", () => ({
  useSupportInfo: vi.fn(),
}));

const mockedUseSupportInfo = vi.mocked(useSupportInfo);

describe("SupportContactInfo", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders live support channel metadata from backend hook", () => {
    mockedUseSupportInfo.mockReturnValue({
      data: {
        email: "help@quizhub.example",
        responseSla: "Within 2 hours",
        businessHours: "Daily, 8am - 8pm UTC",
        securityNotice: "Never share your password.",
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as never);

    render(<SupportContactInfo />);

    expect(screen.getByText("help@quizhub.example")).toHaveAttribute(
      "href",
      "mailto:help@quizhub.example",
    );
    expect(screen.getByText("Within 2 hours")).toBeInTheDocument();
    expect(screen.getByText("Daily, 8am - 8pm UTC")).toBeInTheDocument();
  });

  it("renders loading skeleton while fetching", () => {
    mockedUseSupportInfo.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    } as never);

    render(<SupportContactInfo />);

    expect(
      screen.getByLabelText("Loading support details"),
    ).toBeInTheDocument();
  });
});
