import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

const MOCK_ORDER_ID = "11111111-2222-4333-8444-555555555555";

async function stubPaymentFlow(page: Page) {
  let orderStatus: "pending" | "fulfilled" = "pending";
  let walletBalance = 250;

  await page.route("**/api/v1/auth/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          userId: "e2e-user-1",
          username: "e2e_player",
          email: "player@quizhub.test",
          role: "user",
          isVerified: true,
        },
      }),
    });
  });

  await page.route("**/api/v1/users/me/wallet", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          userId: "e2e-user-1",
          balance: walletBalance,
          lifetimeEarned: walletBalance,
          lifetimeSpent: 0,
          lastEarnedAt: "2026-12-03T10:00:00Z",
          lastSpentAt: null,
          updatedAt: "2026-12-03T10:00:00Z",
        },
      }),
    });
  });

  await page.route("**/api/v1/users/me/coin-transactions*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [],
        meta: {
          pagination: { nextCursor: null, hasNextPage: false, limit: 25 },
        },
      }),
    });
  });

  await page.route("**/api/v1/payments/products*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [
          {
            productId: "prod-popular",
            sku: "coin_pack_popular",
            productType: "coin_pack",
            name: "Popular Pack",
            description: "500 coins + 50 bonus",
            currency: "VND",
            amountMinor: 50000,
            grantConfig: { coinAmount: 500, bonusCoins: 50 },
            isActive: true,
            sortOrder: 2,
          },
        ],
      }),
    });
  });

  await page.route("**/api/v1/payments/orders", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          data: buildOrderPayload(orderStatus),
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [],
        meta: {
          pagination: { nextCursor: null, hasNextPage: false, limit: 10 },
        },
      }),
    });
  });

  await page.route(`**/api/v1/payments/orders/${MOCK_ORDER_ID}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: buildOrderPayload(orderStatus),
      }),
    });
  });

  await page.route("**/api/v1/payments/dev/simulate-webhook", async (route) => {
    orderStatus = "fulfilled";
    walletBalance = 800;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: { outcome: "fulfilled", orderId: MOCK_ORDER_ID },
      }),
    });
  });

  return {
    markFulfilled: () => {
      orderStatus = "fulfilled";
      walletBalance = 800;
    },
  };
}

function buildOrderPayload(status: "pending" | "fulfilled") {
  return {
    orderId: MOCK_ORDER_ID,
    userId: "e2e-user-1",
    productId: "prod-popular",
    productSku: "coin_pack_popular",
    productName: "Popular Pack",
    orderType: "coin_pack",
    status,
    currency: "VND",
    amountMinor: 50000,
    refundedAmountMinor: 0,
    grantConfig: { coinAmount: 500, bonusCoins: 50 },
    fulfillmentRef: status === "fulfilled" ? "coin-tx-1" : null,
    failureReason: null,
    paidAt: status === "fulfilled" ? "2026-12-03T10:01:00Z" : null,
    fulfilledAt: status === "fulfilled" ? "2026-12-03T10:01:01Z" : null,
    cancelledAt: null,
    expiredAt: null,
    createdAt: "2026-12-03T10:00:00Z",
    updatedAt: "2026-12-03T10:01:01Z",
    checkout: {
      attemptId: "att-e2e-1",
      provider: "fake",
      providerOrderCode: 100099,
      checkoutMode: "qr_inline",
      checkoutUrl: "https://pay.payos.vn/web/fake-e2e",
      qrPayment: {
        qrCode: "00020101021238570010A0000007270127000697042201130381234567890",
        bin: "970422",
        accountNumber: "0381234567890",
        accountName: "QUIZHUB DEMO",
        amountMinor: 50000,
        currency: "VND",
        transferContent: "QH100099",
      },
      status: status === "fulfilled" ? "succeeded" : "pending",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    },
  };
}

test.describe("Payments VietQR Checkout Flow", () => {
  test("purchases a coin pack, renders QR quiet zone, and transitions to Fulfilled without full page reload", async ({
    page,
  }) => {
    const controller = await stubPaymentFlow(page);

    await page.goto("/coins");
    await expect(page.getByTestId("coin-pack-store-section")).toBeVisible();
    await page.getByTestId("buy-pack-btn-coin_pack_popular").click();

    await expect(page).toHaveURL(new RegExp(`/payments/${MOCK_ORDER_ID}$`));
    await expect(page.getByTestId("vietqr-checkout-card")).toBeVisible();
    await expect(page.getByTestId("vietqr-quiet-zone")).toHaveClass(/bg-white/);
    await expect(page.getByText("QH100099")).toBeVisible();

    // Simulate payment settling & mobile bank-app return (visibilitychange / focus)
    controller.markFulfilled();
    await page.evaluate(() => {
      window.dispatchEvent(new Event("focus"));
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await expect(page.getByTestId("payment-status-fulfilled")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText("+550")).toBeVisible();
  });
});
