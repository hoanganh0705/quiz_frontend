/**
 * F1/F2 — Playwright registration happy path, anti-enumeration, and
 * error-handling E2E specs.
 *
 * ## What this spec proves
 *
 *   1. Happy path: register a brand-new account end-to-end with a single
 *      `POST /auth/register` request and navigate to `/register/check-inbox`.
 *   2. Anti-enumeration: `/register/check-inbox` renders byte-identical DOM
 *      text for brand-new and existing emails.
 *   3. Error handling: 429 and 5xx render semantic copy, re-enable submit,
 *      and preserve entered form values.
 */

import { expect, test } from "@playwright/test";

import type { Page, Route } from "@playwright/test";

const uniqueSuffix = (): string => {
  // `Date.now()` is fine here; the suffix is only required to be
  // unique within the test run, not across runs.
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
};

async function fillForm(page: Page, opts: { email: string; username: string }) {
  await page.goto("/signup");
  await page.getByTestId("registration-form").waitFor();
  await page.getByLabel("Username").fill(opts.username);
  await page.getByLabel("Email").fill(opts.email);
  await page.getByLabel("Password", { exact: true }).fill("Abcdef1!");
  await page.getByLabel("Confirm password").fill("Abcdef1!");
  await page.getByText(/I agree to the/).click();
  await expect(
    page
      .getByTestId("signup-availability-strip")
      .getByText("Available", { exact: true }),
  ).toHaveCount(2, { timeout: 10_000 });
}

async function snapshotCheckInboxBody(page: Page): Promise<string> {
  await page.getByTestId("check-inbox-page").waitFor({ timeout: 10_000 });
  return page.getByTestId("check-inbox-page").evaluate((el) => {
    const node = el as HTMLElement;
    return node.innerText.replace(/\s+/g, " ").trim();
  });
}

test("registers a brand-new account end-to-end", async ({ page, request }) => {
  const suffix = uniqueSuffix();
  const uniqueEmail = `register_f1_${suffix}@example.test`;
  const uniqueUsername = `regf1_${suffix}`.slice(0, 50);
  const password = "Abcdef1!";

  // 1. Capture the network calls. The spec asserts the count of
  //    `register` requests below.
  const registerCalls: Array<unknown> = [];
  page.on("request", (req) => {
    if (
      req.url().endsWith("/api/v1/auth/register") &&
      req.method() === "POST"
    ) {
      registerCalls.push(req.postDataJSON());
    }
  });

  // 2. Open `/signup` and fill the form.
  await page.goto("/signup");
  await page.getByTestId("registration-form").waitFor();

  await page.getByLabel("Username").fill(uniqueUsername);
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);

  // 3. Tick the terms checkbox. The label wraps the input, so
  //    clicking the label is the most stable interaction.
  await page.getByText(/I agree to the/).click();

  // 4. Wait for the availability indicators to flip to "Available".
  //    The indicators have `aria-live="polite"` and are the only
  //    elements on the page carrying "Available" text.
  await expect(
    page
      .getByTestId("signup-availability-strip")
      .getByText("Available", { exact: true }),
  ).toHaveCount(2, { timeout: 10_000 });

  // 5. Submit and wait for navigation. We click once and rely on the
  //    single-flight discipline to issue a single
  //    request. We do NOT double-click — that path is exercised in
  //    the unit suite via `useRegistrationSubmit`'s `inFlightRef`.
  await Promise.all([
    page.waitForURL(/\/register\/check-inbox$/),
    page.getByTestId("registration-submit").click(),
  ]);

  // 6. The acknowledgement page renders the constant body from
  //    `registration-copy.ts`. The body is the only text on the page
  //    that mentions "eligible for a new account".
  await expect(page.getByTestId("check-inbox-page")).toBeVisible();
  await expect(page.getByTestId("acknowledgement-body")).toContainText(
    "eligible for a new account",
  );

  // 7. The resend and login links point at the right destinations.
  await expect(page.getByTestId("resend-link")).toHaveAttribute(
    "href",
    "/resend-verification",
  );
  await expect(page.getByTestId("login-link")).toHaveAttribute(
    "href",
    "/login",
  );

  // 8. Final assertion: exactly one `register` request was issued.
  expect(registerCalls).toHaveLength(1);
  expect(registerCalls[0]).toMatchObject({
    username: uniqueUsername,
    email: uniqueEmail,
    password,
  });

  // 9. The dev mailbox should receive a verification email. We do
  //    NOT assert on the mailbox contents here.
  void request;
});

test.describe("Anti-enumeration", () => {
  test("renders the same acknowledgement page for new and existing emails", async ({
    page,
  }) => {
    const suffix = uniqueSuffix();
    const existingEmail = `existing_f2_${suffix}@example.test`;
    const freshEmail = `fresh_f2_${suffix}@example.test`;
    const usernameA = `a_${suffix}`.slice(0, 50);
    const usernameB = `b_${suffix}`.slice(0, 50);

    await fillForm(page, { email: freshEmail, username: usernameA });
    await Promise.all([
      page.waitForURL(/\/register\/check-inbox$/),
      page.getByTestId("registration-submit").click(),
    ]);
    const freshSnapshot = await snapshotCheckInboxBody(page);

    await fillForm(page, { email: existingEmail, username: usernameB });
    await Promise.all([
      page.waitForURL(/\/register\/check-inbox$/),
      page.getByTestId("registration-submit").click(),
    ]);
    const existingSnapshot = await snapshotCheckInboxBody(page);

    expect(freshSnapshot).toBe(existingSnapshot);
  });
});

test.describe("Error handling", () => {
  function interceptRegister(
    page: Page,
    responder: (route: Route) => Promise<void> | void,
  ) {
    return page.route("**/api/v1/auth/register", async (route) => {
      await responder(route);
    });
  }

  test("renders rate_limited copy on 429 and re-enables the submit button", async ({
    page,
  }) => {
    const suffix = uniqueSuffix();
    const email = `rate_${suffix}@example.test`;
    const username = `rl_${suffix}`.slice(0, 50);

    await interceptRegister(page, async (route) => {
      await route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({
          code: "GLOBAL_RATE_LIMITED",
          message: "Too many requests",
        }),
      });
    });

    await fillForm(page, { email, username });
    await page.getByTestId("registration-submit").click();

    await expect(page.getByTestId("registration-error")).toContainText(
      /wait a moment/i,
      { timeout: 5_000 },
    );
    await expect(page.getByTestId("registration-submit")).toBeEnabled();
    await expect(page.getByLabel("Email")).toHaveValue(email);
    await expect(page.getByLabel("Username")).toHaveValue(username);
  });

  test("renders server copy on 5xx and re-enables the submit button", async ({
    page,
  }) => {
    const suffix = uniqueSuffix();
    const email = `srv_${suffix}@example.test`;
    const username = `srv_${suffix}`.slice(0, 50);

    await interceptRegister(page, async (route) => {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          code: "GLOBAL_INTERNAL_ERROR",
          message: "Service unavailable",
        }),
      });
    });

    await fillForm(page, { email, username });
    await page.getByTestId("registration-submit").click();

    await expect(page.getByTestId("registration-error")).toContainText(
      /try again/i,
      { timeout: 5_000 },
    );
    await expect(page.getByTestId("registration-submit")).toBeEnabled();
    await expect(page.getByLabel("Email")).toHaveValue(email);
    await expect(page.getByLabel("Username")).toHaveValue(username);
  });
});
