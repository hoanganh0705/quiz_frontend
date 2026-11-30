import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { AuditLogExportButton } from "../AuditLogExportButton";

describe("AuditLogExportButton", () => {
  it("renders CSV and JSON export buttons and forwards active filters on click", async () => {
    const onExport = vi.fn().mockResolvedValue(undefined);
    const filters = { action: "badge.revoked", targetType: "achievement" };

    render(<AuditLogExportButton filters={filters} onExport={onExport} />);

    expect(
      screen.queryByTestId("audit-log-export-unsupported"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("audit-log-export-csv"));

    await waitFor(() => {
      expect(onExport).toHaveBeenCalledWith("csv", filters);
    });

    fireEvent.click(screen.getByTestId("audit-log-export-json"));

    await waitFor(() => {
      expect(onExport).toHaveBeenCalledWith("json", filters);
    });
  });
});
