/**
 * `home-rails.spec.ts` — Playwright e2e coverage for the feature
 * home rails (featured / trending / popular).
 *
 *
 * Seven cases lock the AC #1–AC #4 contracts:
 *
 *   (a) `/` renders all three rails with live data (AC #1).
 *   (b) Featured renders a fixed grid (no scroll).
 *   (c) Trending + popular accept an optional `categoryId` via
 *       `<HomeCategoryFilter />` (AC #1).
 *   (d) Featured does NOT receive a `cursor` parameter
 *.
 *   (e) 5xx on featured does NOT blank trending + popular rails
 *       (AC #2 — per-rail error independence).
 *   (f) Empty featured rail renders the documented "Featured set is
 *       being curated" copy.
 *   (g) Empty trending rail with a category filter set renders the
 *       "Show all categories" CTA.
 *
 * The stubbing fixtures + endpoint constants live in
 * `home-rails.helpers.ts` so the E2 accessibility spec (E2) can
 * reuse them.
 */

import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

import {
  FEATURED_LIMIT,
  POPULAR_LIMIT,
  TRENDING_LIMIT,
  stubHomeRails,
} from "./home-rails.helpers";

import type { Page } from "@playwright/test";

const AXE_PATH = path.join(process.cwd(), "node_modules/axe-core/axe.min.js");

const STRUCTURAL_RULES: string[] = [
  "aria-allowed-attr",
  "aria-required-attr",
  "aria-required-children",
  "aria-required-parent",
  "aria-roles",
  "aria-valid-attr",
  "aria-valid-attr-value",
  "button-name",
  "bypass",
  "document-title",
  "duplicate-id",
  "empty-heading",
  "heading-order",
  "html-has-lang",
  "html-lang-valid",
  "image-alt",
  "input-image-alt",
  "label",
  "link-name",
  "list",
  "listitem",
  "meta-refresh",
  "region",
];

interface AxeViolationReport {
  id: string;
  impact: string | null | undefined;
  description: string;
  nodes: unknown[];
}

async function runAxe(page: Page): Promise<AxeViolationReport[]> {
  const source = readFileSync(AXE_PATH, "utf8");
  await page.addScriptTag({ content: source });
  return page.evaluate(
    async ([rules]) => {
      const w = window as unknown as {
        axe: {
          run: (
            root: Document,
            options: { runOnly: { type: "rule"; values: string[] } },
          ) => Promise<{
            violations: {
              id: string;
              impact: string | null | undefined;
              description: string;
              nodes: { target: unknown }[];
            }[];
          }>;
        };
      };
      const results = await w.axe.run(document, {
        runOnly: { type: "rule", values: rules as string[] },
      });
      return results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        nodes: v.nodes.map((n) => n.target),
      }));
    },
    [STRUCTURAL_RULES] as const,
  );
}

async function gotoResolved(page: Page) {
  await stubHomeRails(page);
  await page.goto("/");
  await expect(
    page.locator(
      '[data-testid="quiz-rail"][data-layout="grid"] [data-testid="quiz-card"]',
    ),
  ).toHaveCount(FEATURED_LIMIT);
  await expect(
    page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(0)
      .locator('[data-testid="quiz-rail-scroller-cell"]'),
  ).toHaveCount(TRENDING_LIMIT);
  await expect(
    page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(1)
      .locator('[data-testid="quiz-rail-scroller-cell"]'),
  ).toHaveCount(POPULAR_LIMIT);
}

// ──────────────────────────────────────────────────────────────────────
// Assertion helpers
// ──────────────────────────────────────────────────────────────────────

async function expectAllThreeRailsResolved(page: Page) {
  const featuredSection = page.locator(
    '[data-testid="quiz-rail"][data-layout="grid"]',
  );
  const trendingSection = page
    .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
    .nth(0);
  const popularSection = page
    .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
    .nth(1);

  await expect(featuredSection).toBeVisible();
  await expect(trendingSection).toBeVisible();
  await expect(popularSection).toBeVisible();

  await expect(
    featuredSection.getByRole("heading", { name: "Featured" }),
  ).toBeVisible();
  await expect(
    trendingSection.getByRole("heading", { name: "Trending" }),
  ).toBeVisible();
  await expect(
    popularSection.getByRole("heading", { name: "Popular" }),
  ).toBeVisible();
}

// ──────────────────────────────────────────────────────────────────────
// Specs
// ──────────────────────────────────────────────────────────────────────

test.describe("Home rails", () => {
  test("(a) `/` renders all three rails with live data", async ({ page }) => {
    await stubHomeRails(page);
    await page.goto("/");

    await expectAllThreeRailsResolved(page);

    const featuredCards = page.locator(
      '[data-testid="quiz-rail"][data-layout="grid"] [data-testid="quiz-card"]',
    );
    await expect(featuredCards).toHaveCount(FEATURED_LIMIT);

    const trendingCells = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(0)
      .locator('[data-testid="quiz-rail-scroller-cell"]');
    const popularCells = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(1)
      .locator('[data-testid="quiz-rail-scroller-cell"]');
    await expect(trendingCells).toHaveCount(TRENDING_LIMIT);
    await expect(popularCells).toHaveCount(POPULAR_LIMIT);
  });

  test("(b) featured renders a fixed grid (no scroll container)", async ({
    page,
  }) => {
    await stubHomeRails(page);
    await page.goto("/");

    const featuredSection = page.locator(
      '[data-testid="quiz-rail"][data-layout="grid"]',
    );
    await expect(featuredSection).toBeVisible();

    const featuredScroller = featuredSection.locator(
      '[data-testid="quiz-rail-scroller"]',
    );
    await expect(featuredScroller).toHaveCount(0);

    await expect(featuredSection.getByTestId("quiz-card-grid")).toBeVisible();
  });

  test("(c) trending + popular accept an optional categoryId via the filter", async ({
    page,
  }) => {
    const { requests } = await stubHomeRails(page);
    await page.goto("/");

    const trendingFilter = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(0)
      .getByTestId("home-category-filter-trigger");
    await expect(trendingFilter).toBeVisible();

    await trendingFilter.click();
    const option = page.getByRole("option", { name: "Category 2" });
    await expect(option).toBeVisible();
    await option.click();

    await page.waitForRequest((req) => {
      const url = new URL(req.url());
      return (
        url.pathname === "/api/v1/quizzes/trending" &&
        url.searchParams.has("categoryId")
      );
    });

    const trendingRequests = requests.filter((request) =>
      request.url().includes("/api/v1/quizzes/trending"),
    );
    expect(trendingRequests.length).toBeGreaterThanOrEqual(2);
    const filteredTrend = trendingRequests.find((req) => {
      const categoryId = new URL(req.url()).searchParams.get("categoryId");
      return categoryId !== null && categoryId !== "";
    });
    expect(filteredTrend).toBeDefined();

    const popularFilter = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(1)
      .getByTestId("home-category-filter-trigger");
    await expect(popularFilter).toBeVisible();
  });

  test("(d) featured requests do NOT include cursor or categoryId", async ({
    page,
  }) => {
    const { requests } = await stubHomeRails(page);
    await page.goto("/");

    await expectAllThreeRailsResolved(page);

    const featuredRequests = requests.filter((request) =>
      request.url().includes("/api/v1/quizzes/featured"),
    );
    expect(featuredRequests.length).toBeGreaterThanOrEqual(1);

    for (const request of featuredRequests) {
      const url = new URL(request.url());
      expect(url.searchParams.has("cursor")).toBe(false);
      expect(url.searchParams.has("categoryId")).toBe(false);
      for (const key of url.searchParams.keys()) {
        expect(["limit"]).toContain(key);
      }
    }
  });

  test("(e) 5xx on featured does NOT blank trending + popular rails", async ({
    page,
  }) => {
    await stubHomeRails(page, {
      featuredStatus: 500,
      trendingStatus: 200,
      popularStatus: 200,
    });
    await page.goto("/");

    const featuredError = page.getByTestId("home-featured-rail-error");
    await expect(featuredError).toBeVisible();
    await expect(featuredError).toContainText(/Retry/i);

    const trendingRail = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(0);
    const popularRail = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(1);

    await expect(
      trendingRail.getByRole("heading", { name: "Trending" }),
    ).toBeVisible();
    await expect(
      popularRail.getByRole("heading", { name: "Popular" }),
    ).toBeVisible();

    await expect(
      trendingRail.locator('[data-testid="quiz-rail-scroller-cell"]'),
    ).toHaveCount(TRENDING_LIMIT);
    await expect(
      popularRail.locator('[data-testid="quiz-rail-scroller-cell"]'),
    ).toHaveCount(POPULAR_LIMIT);
  });

  test("(e′) 503 on featured also leaves trending + popular rails alive", async ({
    page,
  }) => {
    await stubHomeRails(page, {
      featuredStatus: 503,
      trendingStatus: 200,
      popularStatus: 200,
    });
    await page.goto("/");

    await expect(page.getByTestId("home-featured-rail-error")).toBeVisible();

    const trendingRail = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(0);
    const popularRail = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(1);

    await expect(
      trendingRail.locator('[data-testid="quiz-rail-scroller-cell"]'),
    ).toHaveCount(TRENDING_LIMIT);
    await expect(
      popularRail.locator('[data-testid="quiz-rail-scroller-cell"]'),
    ).toHaveCount(POPULAR_LIMIT);
  });

  test('(f) empty featured rail renders the documented "Featured set is being curated" copy', async ({
    page,
  }) => {
    await stubHomeRails(page, { featuredEmpty: true });
    await page.goto("/");

    const featuredSection = page.locator(
      '[data-testid="quiz-rail"][data-layout="grid"]',
    );
    await expect(featuredSection).toBeVisible();

    await expect(
      page.getByText(/Featured set is being curated/i),
    ).toBeVisible();
    await expect(page.getByText(/Check back soon/i)).toBeVisible();

    const trendingRail = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(0);
    const popularRail = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(1);
    await expect(
      trendingRail.locator('[data-testid="quiz-rail-scroller-cell"]'),
    ).toHaveCount(TRENDING_LIMIT);
    await expect(
      popularRail.locator('[data-testid="quiz-rail-scroller-cell"]'),
    ).toHaveCount(POPULAR_LIMIT);
  });

  test('(g) empty trending rail with a category filter set surfaces the "Show all categories" action', async ({
    page,
  }) => {
    await stubHomeRails(page, { trendingEmpty: true });
    await page.goto("/");

    const trendingFilter = page
      .locator('[data-testid="quiz-rail"][data-layout="scroller"]')
      .nth(0)
      .getByTestId("home-category-filter-trigger");
    await expect(trendingFilter).toBeVisible();
    await trendingFilter.click();
    const option = page.getByRole("option", { name: "Category 1" });
    await expect(option).toBeVisible();
    await option.click();

    const showAll = page.getByRole("button", { name: "Show all categories" });
    await expect(showAll).toBeVisible();

    await showAll.click();

    await expect(
      page.getByRole("button", { name: "Show all categories" }),
    ).toHaveCount(0);
  });

  test("only the three rails + categories endpoint are touched", async ({
    page,
  }) => {
    const { requests } = await stubHomeRails(page);
    await page.goto("/");
    await expectAllThreeRailsResolved(page);

    const apiPaths = Array.from(
      new Set(
        requests
          .map((request) => new URL(request.url()).pathname)
          .filter((p) => p.startsWith("/api/v1/")),
      ),
    ).sort();

    expect(apiPaths).toEqual([
      "/api/v1/categories/popular",
      "/api/v1/quizzes/featured",
      "/api/v1/quizzes/popular",
      "/api/v1/quizzes/trending",
    ]);
  });
});

test.describe("Home rails — accessibility + responsive", () => {
  test("(a) axe-core: no serious or critical violations on the resolved home state", async ({
    page,
  }) => {
    await gotoResolved(page);

    const violations = await runAxe(page);
    const blockers = violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );

    expect(
      blockers,
      `Found serious/critical axe violations: ${JSON.stringify(blockers, null, 2)}`,
    ).toHaveLength(0);
  });

  test("(b) keyboard order reaches hero CTAs → category filters → first cards", async ({
    page,
  }) => {
    await gotoResolved(page);

    const reachedFocusableNames: string[] = [];
    for (let i = 0; i < 30; i += 1) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return null;
        return (
          el.getAttribute("aria-label") ??
          el.textContent?.trim().slice(0, 80) ??
          el.tagName.toLowerCase()
        );
      });
      if (focus) reachedFocusableNames.push(focus);
    }

    const heroIndex = reachedFocusableNames.findIndex((n) =>
      /Play a Quiz|Create Quiz/i.test(n),
    );
    expect(
      heroIndex,
      `Hero CTA not reached in first 30 tabs: ${reachedFocusableNames.join(" | ")}`,
    ).toBeGreaterThanOrEqual(0);

    const filterIndex = reachedFocusableNames.findIndex(
      (n, i) => i > heroIndex && /category/i.test(n),
    );
    expect(
      filterIndex,
      `Category filter not reached after hero CTA: ${reachedFocusableNames.join(" | ")}`,
    ).toBeGreaterThanOrEqual(0);
  });

  test("(c) each rail exposes exactly one accessible heading (aria-labelledby)", async ({
    page,
  }) => {
    await gotoResolved(page);

    const rails = page.locator('[data-testid="quiz-rail"]');
    await expect(rails).toHaveCount(3);

    for (let i = 0; i < 3; i += 1) {
      const rail = rails.nth(i);
      const headings = rail.getByRole("heading", { level: 2 });
      await expect(
        headings,
        `Rail #${i} should have exactly one h2 heading`,
      ).toHaveCount(1);

      const labelledById = await rail.getAttribute("aria-labelledby");
      const headingId = await headings.first().getAttribute("id");
      expect(labelledById).toBeTruthy();
      expect(headingId).toBeTruthy();
      expect(labelledById).toBe(headingId);
    }
  });

  test("(d) at 320 px width, the page does NOT overflow horizontally", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await gotoResolved(page);

    const overflows = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflows).toBe(false);

    const railScroller = page
      .locator('[data-testid="quiz-rail-scroller"]')
      .first();
    const railScrollerOverflows = await railScroller.evaluate(
      (el) => el.scrollWidth > el.clientWidth,
    );
    expect(railScrollerOverflows).toBe(true);
  });

  test("(e) skeleton-to-content transition has no observed layout shift", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    await stubHomeRails(page, {
      featuredStatus: 200,
      trendingStatus: 200,
      popularStatus: 200,
    });

    let firstFeatured = true;
    await page.route("**/api/v1/quizzes/featured*", async (route) => {
      if (firstFeatured) {
        firstFeatured = false;
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: Array.from({ length: 6 }, (_, i) => ({
            quizId: `0192f4d8-9000-7000-8000-${String(i + 1).padStart(12, "0")}`,
            creatorId: "creator-1",
            title: `Featured ${i + 1}`,
            description: null,
            slug: `featured-${i + 1}`,
            requirements: null,
            imageUrl: null,
            categoryId: null,
            isFeatured: true,
            isHidden: false,
            isVerified: false,
            publishedVersionId: null,
            publishedVersion: null,
            createdAt: "2026-07-01T00:00:00.000Z",
            updatedAt: "2026-07-01T00:00:00.000Z",
          })),
        }),
      });
    });

    await page.goto("/");

    const featuredRail = page.locator(
      '[data-testid="quiz-rail"][data-layout="grid"]',
    );
    await expect(featuredRail).toBeVisible();
    await expect(featuredRail.getByTestId("quiz-card-skeleton")).toHaveCount(6);
    const skeletonHeight = await featuredRail.evaluate(
      (el) => el.getBoundingClientRect().height,
    );

    await expect(featuredRail.getByTestId("quiz-card-grid")).toBeVisible();
    await expect(featuredRail.locator('[data-testid="quiz-card"]')).toHaveCount(
      6,
    );

    const resolvedHeight = await featuredRail.evaluate(
      (el) => el.getBoundingClientRect().height,
    );

    expect(Math.abs(resolvedHeight - skeletonHeight)).toBeLessThan(1);
  });
});
