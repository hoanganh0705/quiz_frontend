import { describe, expect, it } from "vitest";

import {
  formatMinorCurrency,
  getPackTotalCoins,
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

  it("computes total coins from base + bonus grantConfig safely", () => {
    expect(getPackTotalCoins({ coinAmount: 500, bonusCoins: 50 })).toEqual({
      baseCoins: 500,
      bonusCoins: 50,
      totalCoins: 550,
    });
    expect(getPackTotalCoins({})).toEqual({
      baseCoins: 0,
      bonusCoins: 0,
      totalCoins: 0,
    });
  });

  it("resolves known Vietnamese bank BINs and falls back cleanly", () => {
    expect(resolveBankName("970422")).toBe("MB Bank");
    expect(resolveBankName("970436")).toBe("Vietcombank");
    expect(resolveBankName("999999")).toBe("Bank BIN 999999");
  });

  it("identifies active vs terminal payment order statuses", () => {
    expect(isActivePaymentOrderStatus("pending")).toBe(true);
    expect(isActivePaymentOrderStatus("paid")).toBe(true);
    expect(isActivePaymentOrderStatus("fulfilled")).toBe(false);
    expect(isActivePaymentOrderStatus("expired")).toBe(false);
    expect(isActivePaymentOrderStatus("requires_review")).toBe(false);
  });
});
