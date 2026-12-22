/**
 * `solo-attempt.spec.ts` — Playwright E2E coverage for the solo quiz attempt journey:
 *
 *   1. Full happy path: `/quizzes/[slug]` → Start attempt → `/quizzes/[slug]/attempt`
 *      (answer all questions, submit) → `/quizzes/[slug]/results?attemptId=...`
 *      (verify score hero + per-question breakdown).
 *   2. Direct `/quizzes/[slug]/start` redirect to `/quizzes/[slug]/attempt`.
 *   3. Submission API failure recovery: first `POST /attempts/:id/complete` returns
 *      500 (`GLOBAL_INTERNAL_ERROR`), runner preserves answers and re-enables Submit,
 *      and retry completes and navigates to `/quizzes/[slug]/results`.
 */

import { expect, test } from "@playwright/test";

import type { BrowserContext, Page, Request } from "@playwright/test";

// ---------------------------------------------------------------------------
// Seed fixtures
// ---------------------------------------------------------------------------

const USER_ID = "0192f4d8-3333-7000-8000-000000000101";
const QUIZ_ID = "0192f4d8-1111-7000-8000-000000000101";
const QUIZ_VERSION_ID = "0192f4d8-1111-7000-8000-000000000102";
const QUIZ_SLUG = "solo-science-sprint";
const QUIZ_TITLE = "Solo Science Sprint";
const ATTEMPT_ID = "0192f4d8-5555-7000-8000-000000000101";

const Q1_ID = "0192f4d8-6666-7000-8000-000000000001";
const Q1_OPT_A = "0192f4d8-7777-7000-8000-000000000001";
const Q1_OPT_B = "0192f4d8-7777-7000-8000-000000000002";
const Q1_OPT_C = "0192f4d8-7777-7000-8000-000000000003";

const Q2_ID = "0192f4d8-6666-7000-8000-000000000002";
const Q2_OPT_A = "0192f4d8-7777-7000-8000-000000000004";
const Q2_OPT_B = "0192f4d8-7777-7000-8000-000000000005";
const Q2_OPT_C = "0192f4d8-7777-7000-8000-000000000006";

const CORRECT_OPTION_BY_QUESTION: Record<string, string> = {
  [Q1_ID]: Q1_OPT_B,
  [Q2_ID]: Q2_OPT_A,
};

// ---------------------------------------------------------------------------
// Auth cookie helper
// ---------------------------------------------------------------------------

function buildStubJwt(userId: string): string {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString("base64url");
  return `${header}.${payload}.e2e-stub-signature`;
}

async function seedAuthCookie(context: BrowserContext): Promise<void> {
  await context.addCookies([
    {
      name: "auth_token",
      value: buildStubJwt(USER_ID),
      domain: "localhost",
      path: "/",
      httpOnly: false,
      secure: false,
      sameSite: "Lax",
    },
  ]);
}

// ---------------------------------------------------------------------------
// Fixture factories
// ---------------------------------------------------------------------------

function makeQuestions() {
  return [
    {
      questionId: Q1_ID,
      quizVersionId: QUIZ_VERSION_ID,
      position: 1,
      questionText: "Which planet is known as the Red Planet?",
      imageUrl: null,
      createdAt: "2026-07-01T00:00:00.000Z",
      updatedAt: "2026-07-01T00:00:00.000Z",
      answerOptions: [
        {
          optionId: Q1_OPT_A,
          position: 1,
          value: "Venus",
          createdAt: "2026-07-01T00:00:00.000Z",
        },
        {
          optionId: Q1_OPT_B,
          position: 2,
          value: "Mars",
          createdAt: "2026-07-01T00:00:00.000Z",
        },
        {
          optionId: Q1_OPT_C,
          position: 3,
          value: "Jupiter",
          createdAt: "2026-07-01T00:00:00.000Z",
        },
      ],
    },
    {
      questionId: Q2_ID,
      quizVersionId: QUIZ_VERSION_ID,
      position: 2,
      questionText: "What is the chemical symbol for water?",
      imageUrl: null,
      createdAt: "2026-07-01T00:00:00.000Z",
      updatedAt: "2026-07-01T00:00:00.000Z",
      answerOptions: [
        {
          optionId: Q2_OPT_A,
          position: 1,
          value: "H2O",
          createdAt: "2026-07-01T00:00:00.000Z",
        },
        {
          optionId: Q2_OPT_B,
          position: 2,
          value: "CO2",
          createdAt: "2026-07-01T00:00:00.000Z",
        },
        {
          optionId: Q2_OPT_C,
          position: 3,
          value: "NaCl",
          createdAt: "2026-07-01T00:00:00.000Z",
        },
      ],
    },
  ];
}

function makeQuizDetail() {
  return {
    quizId: QUIZ_ID,
    creatorId: null,
    title: QUIZ_TITLE,
    description: "A quick two-question science sprint for solo E2E coverage.",
    slug: QUIZ_SLUG,
    requirements: null,
    imageUrl: null,
    categoryId: null,
    isFeatured: false,
    isHidden: false,
    isVerified: true,
    publishedVersionId: QUIZ_VERSION_ID,
    createdAt: "2026-07-01T00:00:00.000Z",
    updatedAt: "2026-07-01T00:00:00.000Z",
    publishedVersion: {
      quizVersionId: QUIZ_VERSION_ID,
      quizId: QUIZ_ID,
      versionNumber: 1,
      status: "published",
      difficulty: "medium",
      durationMs: 600_000,
      passingScorePercent: 60,
      rewardXp: 50,
      creatorId: null,
      createdAt: "2026-07-01T00:00:00.000Z",
      publishedAt: "2026-07-02T00:00:00.000Z",
      archivedAt: null,
      updatedAt: "2026-07-02T00:00:00.000Z",
      questions: makeQuestions(),
    },
  };
}

function makeQuizStats() {
  return {
    quizId: QUIZ_ID,
    totalAttempts: 42,
    uniquePlayers: 30,
    averageScore: 80,
    averageRating: 4.5,
    bookmarkCount: 12,
    completionRate: 90,
    popularityScore: 55,
    trendingScore: 10,
  };
}

// ---------------------------------------------------------------------------
// Stateful API stub
// ---------------------------------------------------------------------------

interface StubSoloAttemptOptions {
  /** Start the stub with an already-active attempt. */
  hasActiveAttempt?: boolean;
  /** Fail the first `POST /attempts/:id/complete` request to test recovery. */
  failCompleteOnce?: "http-500" | "network-abort";
}

interface StoredAnswer {
  answerId: string;
  attemptId: string;
  questionId: string;
  selectedOptionId: string;
  answeredAt: string;
}

interface StubSoloAttemptHandle {
  requests: Request[];
}

async function stubSoloAttemptFlow(
  page: Page,
  options: StubSoloAttemptOptions = {},
): Promise<StubSoloAttemptHandle> {
  const requests: Request[] = [];
  const startedAt = "2026-12-20T03:00:00.000Z";
  const finishedAt = "2026-12-20T03:01:30.000Z";

  let hasActiveAttempt = options.hasActiveAttempt ?? false;
  let isCompleted = false;
  let completeAttempts = 0;
  const answersByQuestion: Record<string, StoredAnswer> = {};

  function computeScore() {
    const questions = makeQuestions();
    let correctCount = 0;
    for (const q of questions) {
      const submitted = answersByQuestion[q.questionId];
      if (
        submitted &&
        submitted.selectedOptionId === CORRECT_OPTION_BY_QUESTION[q.questionId]
      ) {
        correctCount += 1;
      }
    }
    const totalQuestions = questions.length;
    const scorePercent =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    return { correctCount, totalQuestions, scorePercent };
  }

  function makeActiveAttemptSummary() {
    return {
      attemptId: ATTEMPT_ID,
      quizId: QUIZ_ID,
      quizTitle: QUIZ_TITLE,
      quizSlug: QUIZ_SLUG,
      versionNumber: 1,
      difficulty: "medium",
      contextType: "solo",
      status: "started",
      scorePercent: null,
      correctCount: null,
      startedAt,
      finishedAt: null,
      xpEarned: 0,
    };
  }

  function makeReviewPayload() {
    const { correctCount, totalQuestions, scorePercent } = computeScore();
    const questions = makeQuestions().map((q) => {
      const submitted = answersByQuestion[q.questionId];
      const correctOptionId = CORRECT_OPTION_BY_QUESTION[q.questionId];
      const selectedOptionId = submitted?.selectedOptionId ?? null;
      const isCorrect =
        selectedOptionId === null ? null : selectedOptionId === correctOptionId;

      return {
        questionId: q.questionId,
        position: q.position,
        questionText: q.questionText,
        imageUrl: null,
        selectedOptionId,
        isCorrect,
        timeTakenMs: 1200,
        answeredAt: submitted?.answeredAt ?? finishedAt,
        explanation:
          q.questionId === Q1_ID
            ? "Iron oxide on the surface gives Mars its reddish appearance."
            : "Each water molecule contains two hydrogen atoms and one oxygen atom.",
        answerOptions: q.answerOptions.map((opt) => ({
          optionId: opt.optionId,
          position: opt.position,
          value: opt.value,
          isCorrect: opt.optionId === correctOptionId,
          explanation: null,
        })),
      };
    });

    return {
      attemptId: ATTEMPT_ID,
      status: "completed",
      quizId: QUIZ_ID,
      quizTitle: QUIZ_TITLE,
      quizSlug: QUIZ_SLUG,
      versionNumber: 1,
      difficulty: "medium",
      passingScorePercent: 60,
      scorePercent,
      correctCount,
      totalQuestions,
      timeTakenMs: 90_000,
      xpEarned: 50,
      finishedAt,
      questions,
    };
  }

  page.on("request", (request) => {
    if (request.url().includes("/api/v1/")) {
      requests.push(request);
    }
  });

  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    const method = route.request().method();

    // ── Auth & user bootstrap ──────────────────────────────────────────
    if (pathname === "/api/v1/auth/me" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            userId: USER_ID,
            username: "solo_player",
            email: "solo@quizhub.test",
            role: "user",
            isVerified: true,
          },
        }),
      });
      return;
    }

    if (
      (pathname === "/api/v1/users/me" ||
        pathname === "/api/v1/users/me/profile") &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            userId: USER_ID,
            username: "solo_player",
            displayName: "Solo Player",
            email: "solo@quizhub.test",
            isVip: false,
          },
        }),
      });
      return;
    }

    // ── Bookmarks & auxiliary endpoints on quiz detail ─────────────────
    if (pathname.includes("/bookmarks/quizzes/") && pathname.endsWith("/status")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { bookmarked: false, collections: [] },
        }),
      });
      return;
    }

    if (pathname === "/api/v1/bookmarks/collections" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { items: [] } }),
      });
      return;
    }

    // ── Quiz detail, stats, related, reviews ───────────────────────────
    if (pathname.endsWith("/related") && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [] }),
      });
      return;
    }

    if (pathname.endsWith("/stats") && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: makeQuizStats() }),
      });
      return;
    }

    if (pathname.endsWith("/reviews") && method === "GET") {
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
      return;
    }

    if (
      (pathname === `/api/v1/quizzes/${QUIZ_SLUG}` ||
        pathname === `/api/v1/quizzes/${QUIZ_ID}`) &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: makeQuizDetail() }),
      });
      return;
    }

    // ── Attempts list (active check) ───────────────────────────────────
    if (pathname === "/api/v1/users/me/attempts" && method === "GET") {
      const statusFilter = url.searchParams.get("status");
      const items =
        hasActiveAttempt && !isCompleted && (!statusFilter || statusFilter === "started")
          ? [makeActiveAttemptSummary()]
          : [];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: items,
          meta: {
            pagination: { nextCursor: null, hasNextPage: false, limit: 1 },
          },
        }),
      });
      return;
    }

    // ── Start attempt ──────────────────────────────────────────────────
    if (
      pathname === `/api/v1/quizzes/${QUIZ_ID}/attempts` &&
      method === "POST"
    ) {
      hasActiveAttempt = true;
      isCompleted = false;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            attemptId: ATTEMPT_ID,
            quizId: QUIZ_ID,
            quizVersionId: QUIZ_VERSION_ID,
            status: "started",
            startedAt,
          },
        }),
      });
      return;
    }

    // ── Attempt detail ─────────────────────────────────────────────────
    if (pathname === `/api/v1/attempts/${ATTEMPT_ID}` && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            attemptId: ATTEMPT_ID,
            quizId: QUIZ_ID,
            quizVersionId: QUIZ_VERSION_ID,
            status: isCompleted ? "completed" : "started",
            startedAt,
            finishedAt: isCompleted ? finishedAt : null,
          },
        }),
      });
      return;
    }

    // ── Attempt answers (GET / POST / DELETE) ──────────────────────────
    if (
      pathname === `/api/v1/attempts/${ATTEMPT_ID}/answers` &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: Object.values(answersByQuestion),
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/attempts/${ATTEMPT_ID}/answers` &&
      method === "POST"
    ) {
      const payload = JSON.parse(route.request().postData() ?? "{}") as {
        questionId?: string;
        selectedOptionId?: string;
      };
      const questionId = payload.questionId ?? "";
      const selectedOptionId = payload.selectedOptionId ?? "";
      const stored: StoredAnswer = {
        answerId: `ans-${questionId}`,
        attemptId: ATTEMPT_ID,
        questionId,
        selectedOptionId,
        answeredAt: new Date().toISOString(),
      };
      answersByQuestion[questionId] = stored;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ data: stored }),
      });
      return;
    }

    const withdrawMatch = pathname.match(
      new RegExp(`^/api/v1/attempts/${ATTEMPT_ID}/answers/([^/]+)$`),
    );
    if (withdrawMatch && method === "DELETE") {
      delete answersByQuestion[withdrawMatch[1]];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { deleted: true } }),
      });
      return;
    }

    // ── Complete attempt ───────────────────────────────────────────────
    if (
      pathname === `/api/v1/attempts/${ATTEMPT_ID}/complete` &&
      method === "POST"
    ) {
      completeAttempts += 1;
      if (options.failCompleteOnce && completeAttempts === 1) {
        if (options.failCompleteOnce === "network-abort") {
          await route.abort("failed");
          return;
        }
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            type: "about:blank",
            title: "Internal Server Error",
            status: 500,
            extensions: { code: "GLOBAL_INTERNAL_ERROR" },
          }),
        });
        return;
      }

      isCompleted = true;
      hasActiveAttempt = false;
      const { correctCount, scorePercent } = computeScore();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            attemptId: ATTEMPT_ID,
            quizId: QUIZ_ID,
            status: "completed",
            scorePercent,
            correctCount,
            timeTakenMs: 90_000,
            xpEarned: 50,
            finishedAt,
          },
        }),
      });
      return;
    }

    // ── Post-attempt review (results page) ─────────────────────────────
    if (
      pathname === `/api/v1/attempts/${ATTEMPT_ID}/review` &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: makeReviewPayload(),
        }),
      });
      return;
    }

    // Fallback for non-critical background queries (analytics, notifications, etc.)
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: null }),
    });
  });

  return { requests };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe("Solo quiz attempt journey", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    await seedAuthCookie(context);
  });

  test("completes full solo attempt journey from quiz detail through runner to scored results", async ({
    page,
  }) => {
    const handle = await stubSoloAttemptFlow(page);

    // 1. Quiz detail page
    await page.goto(`/quizzes/${QUIZ_SLUG}`);
    await expect(
      page.getByRole("heading", { level: 1, name: QUIZ_TITLE }),
    ).toBeVisible();

    const startButton = page.getByTestId("quiz-start-attempt-button");
    await expect(startButton).toBeVisible();
    await expect(startButton).toBeEnabled();

    // 2. Start attempt → navigates to /quizzes/[slug]/attempt
    await startButton.click();
    await page.waitForURL(
      (url) => url.pathname === `/quizzes/${QUIZ_SLUG}/attempt`,
    );

    expect(
      handle.requests.some(
        (req) =>
          req.method() === "POST" &&
          req.url().includes(`/api/v1/quizzes/${QUIZ_ID}/attempts`),
      ),
    ).toBe(true);

    // 3. Answer Question 1 (correct: Mars) and advance
    await expect(page.getByTestId("attempt-runner")).toBeVisible();
    await expect(page.getByTestId(`question-card-${Q1_ID}`)).toContainText(
      "Which planet is known as the Red Planet?",
    );
    await page.getByTestId(`qc-${Q1_ID}-${Q1_OPT_B}`).click();
    await expect(page.getByText("1 / 2 answered")).toBeVisible();

    await page.getByTestId("attempt-runner-next").click();

    // 4. Answer Question 2 (incorrect: CO2) and submit quiz
    await expect(page.getByTestId(`question-card-${Q2_ID}`)).toContainText(
      "What is the chemical symbol for water?",
    );
    await page.getByTestId(`qc-${Q2_ID}-${Q2_OPT_B}`).click();
    await expect(page.getByText("2 / 2 answered")).toBeVisible();

    await page.getByTestId("attempt-runner-submit-quiz").click();

    // 5. Verify navigation to results page & rendered score + breakdown
    await page.waitForURL(
      (url) =>
        url.pathname === `/quizzes/${QUIZ_SLUG}/results` &&
        url.searchParams.get("attemptId") === ATTEMPT_ID,
    );

    await expect(page.getByTestId("attempt-result-page")).toBeVisible();
    await expect(page.getByTestId("attempt-score-hero")).toBeVisible();
    await expect(page.getByTestId("attempt-score-hero-correct")).toHaveText(
      "1/2",
    );
    await expect(page.getByTestId("attempt-score-hero-percent")).toHaveText(
      "50%",
    );
    await expect(page.getByTestId("attempt-score-hero-xp")).toContainText(
      "+50 XP",
    );

    // Breakdown rows reflect per-question correctness and answer key
    const breakdown = page.getByTestId("attempt-breakdown");
    await expect(breakdown).toBeVisible();

    const q1Row = page.getByTestId(`attempt-breakdown-row-${Q1_ID}`);
    await expect(
      q1Row.getByTestId("attempt-breakdown-marker-correct"),
    ).toBeVisible();
    await expect(
      page.getByTestId(`attempt-breakdown-row-${Q1_ID}-selected`),
    ).toHaveText("Mars");

    const q2Row = page.getByTestId(`attempt-breakdown-row-${Q2_ID}`);
    await expect(
      q2Row.getByTestId("attempt-breakdown-marker-incorrect"),
    ).toBeVisible();
    await expect(
      page.getByTestId(`attempt-breakdown-row-${Q2_ID}-selected`),
    ).toHaveText("CO2");
    await expect(
      page.getByTestId(`attempt-breakdown-row-${Q2_ID}-correct`),
    ).toHaveText("H2O");
  });

  test("redirects /quizzes/[slug]/start directly to the active attempt runner", async ({
    page,
  }) => {
    await stubSoloAttemptFlow(page, { hasActiveAttempt: true });

    await page.goto(`/quizzes/${QUIZ_SLUG}/start`);
    await page.waitForURL(
      (url) => url.pathname === `/quizzes/${QUIZ_SLUG}/attempt`,
    );

    await expect(page.getByTestId("attempt-runner")).toBeVisible();
    await expect(page.getByTestId(`question-card-${Q1_ID}`)).toBeVisible();
  });

  test("recovers from a submission API failure without losing answers and succeeds on retry", async ({
    page,
  }) => {
    const handle = await stubSoloAttemptFlow(page, {
      hasActiveAttempt: true,
      failCompleteOnce: "http-500",
    });

    await page.goto(`/quizzes/${QUIZ_SLUG}/attempt`);
    await expect(page.getByTestId("attempt-runner")).toBeVisible();

    // Answer both questions correctly
    await page.getByTestId(`qc-${Q1_ID}-${Q1_OPT_B}`).click();
    await page.getByTestId("attempt-runner-next").click();
    await page.getByTestId(`qc-${Q2_ID}-${Q2_OPT_A}`).click();
    await expect(page.getByText("2 / 2 answered")).toBeVisible();

    // First submit fails with HTTP 500
    const submitBtn = page.getByTestId("attempt-runner-submit-quiz");
    await submitBtn.click();

    // User stays on the attempt runner with answers preserved and button re-enabled
    await expect(page).toHaveURL(
      new RegExp(`/quizzes/${QUIZ_SLUG}/attempt$`),
    );
    await expect(submitBtn).toBeEnabled();
    await expect(submitBtn).toHaveText("Submit Quiz");
    await expect(page.getByText("2 / 2 answered")).toBeVisible();

    // Wait past useCompleteAttempt's 500ms retry cooldown, then retry
    await page.waitForTimeout(600);
    await submitBtn.click();

    // Retry succeeds and navigates to scored results
    await page.waitForURL(
      (url) =>
        url.pathname === `/quizzes/${QUIZ_SLUG}/results` &&
        url.searchParams.get("attemptId") === ATTEMPT_ID,
    );

    const completeCalls = handle.requests.filter(
      (req) =>
        req.method() === "POST" &&
        req.url().includes(`/api/v1/attempts/${ATTEMPT_ID}/complete`),
    );
    expect(completeCalls.length).toBe(2);

    await expect(page.getByTestId("attempt-score-hero-correct")).toHaveText(
      "2/2",
    );
    await expect(page.getByTestId("attempt-score-hero-percent")).toHaveText(
      "100%",
    );
  });
});
