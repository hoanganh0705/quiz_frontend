import { describe, expect, it } from "vitest";

import {
  formatMinorCurrency,
  isActivePaymentOrderStatus,
  resolveBankName,
} from "../constants/payment.constants";

describe("payment.constants", () => {
  it("formats VND without fractional decimals and USD with 2 decimals", () => {
    const vnd = formatMinorCurrency(50000, "VND");
    expect(vnd).toBe("50.000 VND");

    const usd = formatMinorCurrency(999, "USD");
    expect(usd).toContain("9.99");
  });

  it("identifies active vs terminal payment order statuses", () => {
    expect(isActivePaymentOrderStatus("pending")).toBe(true);
    expect(isActivePaymentOrderStatus("paid")).toBe(true);
    expect(isActivePaymentOrderStatus("fulfilled")).toBe(false);
    expect(isActivePaymentOrderStatus("expired")).toBe(false);
    expect(isActivePaymentOrderStatus("requires_review")).toBe(false);
  });
});
