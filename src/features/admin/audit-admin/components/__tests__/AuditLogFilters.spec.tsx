import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuditLogFilters } from "../AuditLogFilters";

const mockSetFilter = vi.fn();
const mockResetFilters = vi.fn();
const mockUseAuditLogFilters = vi.fn();

vi.mock("../../hooks/useAuditLogFilters", () => ({
  useAuditLogFilters: () => mockUseAuditLogFilters(),
}));

describe("<AuditLogFilters />", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const filters: Record<string, string | undefined> = {};
    mockUseAuditLogFilters.mockReturnValue({
      filters,
      hasActiveFilters: false,
      setFilter: mockSetFilter,
      setFilters: vi.fn(),
      resetFilters: mockResetFilters,
      getFilter: (field: string) => filters[field],
    });
  });

  it("renders From Date and To Date with YYYY-MM-DD placeholders and trailing calendar buttons", () => {
    render(<AuditLogFilters />);

    const fromInput = screen.getByTestId("audit-log-filter-from");
    const toInput = screen.getByTestId("audit-log-filter-to");

    expect(fromInput).toHaveAttribute("type", "text");
    expect(fromInput).toHaveAttribute("placeholder", "YYYY-MM-DD");
    expect(toInput).toHaveAttribute("type", "text");
    expect(toInput).toHaveAttribute("placeholder", "YYYY-MM-DD");

    expect(
      screen.getByTestId("audit-log-filter-from-calendar"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("audit-log-filter-to-calendar"),
    ).toBeInTheDocument();
  });

  it("keeps partial manual date typing in draft and commits valid YYYY-MM-DD dates", () => {
    render(<AuditLogFilters />);

    const fromInput = screen.getByTestId("audit-log-filter-from");
    fireEvent.change(fromInput, { target: { value: "2026-11" } });
    expect(fromInput).toHaveValue("2026-11");
    expect(mockSetFilter).not.toHaveBeenCalled();

    fireEvent.change(fromInput, { target: { value: "2026-11-29" } });
    expect(mockSetFilter).toHaveBeenCalledWith("from", "2026-11-29T00:00:00Z");
  });

  it("opens the shared DateTimeInput calendar dialog when clicking the trailing calendar icon", () => {
    render(<AuditLogFilters />);

    fireEvent.click(screen.getByTestId("audit-log-filter-from-calendar"));
    expect(
      screen.getByRole("dialog", { name: "Date picker" }),
    ).toBeInTheDocument();
  });
});
