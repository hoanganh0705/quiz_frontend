/**
 * Consolidated Playwright E2E specs for password recovery
 * (`/forgot-password` and `/reset-password`).
 *
 * ## What this spec proves
 *
 *   1. Forgot-password happy path: single `POST /auth/forgot-password`,
 *      neutral acknowledgement without email echo, cooldown copy, no
 *      auto-navigation, no `mailto:` link, and `/login` back link.
 *   2. Forgot-password anti-enumeration: byte-identical body across
 *      unknown/unverified/verified emails, no email echo, and no oracle
 *      phrases.
 *   3. Forgot-password error handling: 429 rate-limit and 5xx server
 *      error render semantic copy, preserve entered email, and re-enable
 *      submit.
 *   4. Reset-password happy path: single `POST /auth/reset-password`
 *      with `{ token, newPassword }`, clears `auth_token` cookie,
 *      broadcasts `LOGGED_OUT` on `BroadcastChannel('auth')`, and routes
 *      to `/login`.
 *   5. Reset-password anti-enumeration & invalid-token handling:
 *      byte-identical invalid-link body for unknown/expired/consumed
 *      (`AUTH_INVALID_TOKEN`), short/malformed token short-circuits
 *      without network call, never echoes token, replaces form, and
 *      links to `/forgot-password`.
 */

import { expect, test } from "@playwright/test";

import type { Page, Route } from "@playwright/test";

const FORGOT_URL = /\/api\/v1\/auth\/forgot-password$/;
const RESET_URL = /\/api\/v1\/auth\/reset-password$/;

const EMAIL_NEW = "forgot_e2_new@example.test";
const EMAIL_UNVERIFIED = "forgot_e2_unverified@example.test";
const EMAIL_VERIFIED = "forgot_e2_verified@example.test";

const RESET_TOKEN = "a".repeat(64);
const TOKEN_UNKNOWN = "b".repeat(64);
const TOKEN_EXPIRED = "c".repeat(64);
const TOKEN_CONSUMED = "d".repeat(64);
const TOKEN_SHORT = "short";

const uniqueSuffix = (): string => {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
};

const apiSuccessBody = (
  status: number,
  message: string,
  path: string,
): Record<string, unknown> => ({
  statusCode: status,
  message,
  data: { message },
  timestamp: new Date().toISOString(),
  path,
});

const apiErrorBody = (
  status: number,
  code: string,
  path: string,
): Record<string, unknown> => ({
  statusCode: status,
  code,
  message: "synthesized for test",
  isValidationError: false,
  isServerError: status >= 500,
  validationMessages: [],
  timestamp: new Date().toISOString(),
  path,
});

const forceStatus = (
  route: Route,
  status: number,
  code: string,
  path: string,
) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(apiErrorBody(status, code, path)),
  });

const captureForgotBody = async (
  page: Page,
  email: string,
): Promise<string> => {
  await page.goto(`/forgot-password?email=${encodeURIComponent(email)}`);
  const form = page.getByTestId("forgot-form");
  await expect(form).toBeVisible({ timeout: 5_000 });
  await form.locator('input[type="email"]').fill(email);
  await page.getByTestId("forgot-submit").click();

  const body = page.getByTestId("forgot-acknowledgement-body");
  await expect(body).toBeVisible({ timeout: 15_000 });

  const text = await body.textContent();
  if (text === null) {
    throw new Error(`Body for email ${email} was null`);
  }
  return text;
};

const captureInvalidResetBodyViaSubmit = async (
  page: Page,
  token: string,
): Promise<string> => {
  await page.goto(`/reset-password?token=${token}`);
  await page
    .getByTestId("reset-form")
    .locator('input[type="password"]')
    .first()
    .fill("GoodPass1!");
  await page
    .getByTestId("reset-form")
    .locator('input[type="password"]')
    .nth(1)
    .fill("GoodPass1!");
  await page.getByTestId("reset-submit").click();

  const body = page.getByTestId("reset-invalid-body");
  await expect(body).toBeVisible({ timeout: 10_000 });
  const text = await body.textContent();
  if (text === null) {
    throw new Error(`Invalid body for token …${token.slice(-6)} was null`);
  }
  return text;
};

test.describe("Forgot password", () => {
  test("happy path: register, request reset, observe neutral acknowledgement and cooldown", async ({
    page,
  }) => {
    const suffix = uniqueSuffix();
    const uniqueEmail = `forgot_e1_${suffix}@example.test`;
    const uniqueUsername = `forgote1_${suffix}`.slice(0, 50);
    const password = "Abcdef1!";

    await page.goto("/signup");
    await page.getByTestId("registration-form").waitFor();
    await page.getByLabel("Username").fill(uniqueUsername);
    await page.getByLabel("Email").fill(uniqueEmail);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password").fill(password);
    await page.getByText(/I agree to the/).click();

    await expect(
      page
        .getByTestId("signup-availability-strip")
        .getByText("Available", { exact: true }),
    ).toHaveCount(2, { timeout: 10_000 });

    await Promise.all([
      page.waitForURL(/\/register\/check-inbox$/),
      page.getByTestId("registration-submit").click(),
    ]);

    const forgotCalls: Array<unknown> = [];
    page.on("request", (req) => {
      if (
        req.url().endsWith("/api/v1/auth/forgot-password") &&
        req.method() === "POST"
      ) {
        forgotCalls.push(req.postDataJSON());
      }
    });

    await page.goto("/forgot-password");
    await page.getByTestId("forgot-form").waitFor();
    await page
      .getByTestId("forgot-form")
      .locator('input[type="email"]')
      .fill(uniqueEmail);
    await page.getByTestId("forgot-submit").click();

    const body = page.getByTestId("forgot-acknowledgement-body");
    await expect(body).toBeVisible({ timeout: 10_000 });
    await expect(body).toContainText("eligible for a new link");
    await expect(body).not.toContainText(uniqueEmail);
    await expect(body).not.toContainText("@example.test");

    const cooldown = page.getByTestId("forgot-cooldown");
    await expect(cooldown).toBeVisible();
    await expect(cooldown).toContainText(/(?:s|second)/);

    await page.waitForTimeout(500);
    expect(new URL(page.url()).pathname).toBe("/forgot-password");

    const mailtoLinks = await page.locator('a[href^="mailto:"]').count();
    expect(mailtoLinks).toBe(0);

    const backLink = page.getByRole("link", { name: /back to login/i });
    await expect(backLink).toHaveAttribute("href", "/login");

    await expect.poll(() => forgotCalls.length, { timeout: 5_000 }).toBe(1);
    expect(forgotCalls[0]).toEqual({ email: uniqueEmail });
  });

  test("anti-enumeration: renders byte-identical body across account states", async ({
    page,
  }) => {
    const bodyNew = await captureForgotBody(page, EMAIL_NEW);
    const bodyUnverified = await captureForgotBody(page, EMAIL_UNVERIFIED);
    const bodyVerified = await captureForgotBody(page, EMAIL_VERIFIED);

    expect(bodyNew).toBe(bodyUnverified);
    expect(bodyUnverified).toBe(bodyVerified);
  });

  test("anti-enumeration: body never echoes email or oracle phrases", async ({
    page,
  }) => {
    const body = await captureForgotBody(page, EMAIL_VERIFIED);

    expect(body).not.toContain(EMAIL_VERIFIED);
    expect(body).not.toContain("@example.test");
    expect(body).not.toContain("example.test");

    const oraclePhrases = [
      "already",
      "duplicate",
      "exists",
      "verified",
      "invalid",
      "expired",
      "sent",
      "success",
      "account created",
    ];
    const lower = body.toLowerCase();
    for (const phrase of oraclePhrases) {
      expect(lower, `body contained oracle phrase "${phrase}"`).not.toContain(
        phrase,
      );
    }
  });

  test("error handling: 429 shows rate-limited copy and re-enables submit", async ({
    page,
  }) => {
    await page.route(FORGOT_URL, (route) =>
      forceStatus(
        route,
        429,
        "GLOBAL_RATE_LIMITED",
        "/api/v1/auth/forgot-password",
      ),
    );

    await page.goto("/forgot-password");
    const emailInput = page
      .getByTestId("forgot-form")
      .locator('input[type="email"]');
    await emailInput.fill("forgot_e2_429@example.test");
    await page.getByTestId("forgot-submit").click();

    const error = page.getByTestId("forgot-error");
    await expect(error).toBeVisible({ timeout: 10_000 });
    await expect(error).toHaveAttribute("data-error-kind", "rate_limited");
    await expect(emailInput).toBeEnabled();
    await expect(page.getByTestId("forgot-submit")).toBeEnabled();
  });

  test("error handling: 5xx shows recoverable failure copy and preserves email", async ({
    page,
  }) => {
    await page.route(FORGOT_URL, (route) =>
      forceStatus(
        route,
        500,
        "GLOBAL_INTERNAL_ERROR",
        "/api/v1/auth/forgot-password",
      ),
    );

    const email = "forgot_e2_5xx@example.test";
    await page.goto("/forgot-password");
    const emailInput = page
      .getByTestId("forgot-form")
      .locator('input[type="email"]');
    await emailInput.fill(email);
    await page.getByTestId("forgot-submit").click();

    const error = page.getByTestId("forgot-error");
    await expect(error).toBeVisible({ timeout: 10_000 });
    await expect(error).toHaveAttribute("data-error-kind", "server");
    await expect(emailInput).toHaveValue(email);
    await expect(emailInput).toBeEnabled();
    await expect(page.getByTestId("forgot-submit")).toBeEnabled();
  });
});

test.describe("Reset password", () => {
  test("happy path: submits new password, clears auth_token cookie, broadcasts LOGGED_OUT, and routes to /login", async ({
    page,
    context,
  }) => {
    const resetCalls: Array<unknown> = [];
    page.on("request", (req) => {
      if (
        req.url().endsWith("/api/v1/auth/reset-password") &&
        req.method() === "POST"
      ) {
        resetCalls.push(req.postDataJSON());
      }
    });

    await page.route(RESET_URL, (route) =>
      route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(
          apiSuccessBody(
            201,
            "Password updated",
            "/api/v1/auth/reset-password",
          ),
        ),
      }),
    );

    await context.addCookies([
      {
        name: "auth_token",
        value: "stub_pre_reset_token",
        url: "http://localhost:3000",
      },
    ]);

    await page.goto(`/reset-password?token=${RESET_TOKEN}`);
    await expect(page.getByTestId("reset-form")).toBeVisible({
      timeout: 5_000,
    });
    await expect(page.getByTestId("reset-invalid-body")).toHaveCount(0);

    const newPassword = "NewPass1!";
    await page.getByLabel("New password").fill(newPassword);
    await page.getByLabel("Confirm new password").fill(newPassword);

    await page.evaluate(() => {
      const w = window as unknown as {
        __loggedOutPosts?: Array<unknown>;
      };
      w.__loggedOutPosts = [];
      const channel = new BroadcastChannel("auth");
      channel.addEventListener("message", (ev) => {
        w.__loggedOutPosts?.push(ev.data);
      });
    });

    await Promise.all([
      page.waitForURL(/\/login$/),
      page.getByTestId("reset-submit").click(),
    ]);

    await expect.poll(() => resetCalls.length, { timeout: 5_000 }).toBe(1);
    expect(resetCalls[0]).toEqual({
      token: RESET_TOKEN,
      newPassword,
    });

    const cookiesAfter = await context.cookies();
    const hasAuthToken = cookiesAfter.some((c) => c.name === "auth_token");
    expect(hasAuthToken).toBe(false);

    const posts = await page.evaluate(() => {
      const w = window as unknown as {
        __loggedOutPosts?: Array<unknown>;
      };
      return w.__loggedOutPosts ?? [];
    });
    expect(posts).toEqual([{ type: "LOGGED_OUT" }]);
  });

  test("anti-enumeration: AUTH_INVALID_TOKEN renders byte-identical invalid-link body without echoing token", async ({
    page,
  }) => {
    await page.route(RESET_URL, (route) =>
      forceStatus(
        route,
        400,
        "AUTH_INVALID_TOKEN",
        "/api/v1/auth/reset-password",
      ),
    );

    const bodyUnknown = await captureInvalidResetBodyViaSubmit(
      page,
      TOKEN_UNKNOWN,
    );
    const bodyExpired = await captureInvalidResetBodyViaSubmit(
      page,
      TOKEN_EXPIRED,
    );
    const bodyConsumed = await captureInvalidResetBodyViaSubmit(
      page,
      TOKEN_CONSUMED,
    );

    expect(bodyUnknown).toBe(bodyExpired);
    expect(bodyExpired).toBe(bodyConsumed);
    expect(bodyUnknown).not.toContain(TOKEN_UNKNOWN);
    expect(bodyUnknown).not.toContain(TOKEN_UNKNOWN.slice(0, 16));
  });

  test("AUTH_INVALID_TOKEN replaces the form and links to /forgot-password", async ({
    page,
  }) => {
    await page.route(RESET_URL, (route) =>
      forceStatus(
        route,
        400,
        "AUTH_INVALID_TOKEN",
        "/api/v1/auth/reset-password",
      ),
    );

    await page.goto(`/reset-password?token=${TOKEN_UNKNOWN}`);
    await expect(page.getByTestId("reset-form")).toBeVisible({
      timeout: 5_000,
    });

    await page.getByLabel("New password").fill("GoodPass1!");
    await page.getByLabel("Confirm new password").fill("GoodPass1!");
    await page.getByTestId("reset-submit").click();

    const body = page.getByTestId("reset-invalid-body");
    await expect(body).toBeVisible({ timeout: 10_000 });
    await expect(body).toHaveAttribute("data-token-valid", "true");
    await expect(page.getByTestId("reset-form")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /request a new reset link/i }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  test("malformed token renders invalid-link body without issuing a network call", async ({
    page,
  }) => {
    const resetCalls: Array<unknown> = [];
    page.on("request", (req) => {
      if (
        req.url().endsWith("/api/v1/auth/reset-password") &&
        req.method() === "POST"
      ) {
        resetCalls.push(req.postDataJSON());
      }
    });

    await page.goto(`/reset-password?token=${TOKEN_SHORT}`);
    await expect(page.getByTestId("reset-invalid-body")).toBeVisible();

    await page.waitForTimeout(500);
    expect(resetCalls).toHaveLength(0);
  });
});
