/**
 * `multiplayer-room.spec.ts` — Playwright E2E coverage for the multiplayer
 * quiz instance room journey:
 *
 *   1. Directory → Lobby → Live Gameplay:
 *      `/instances` → click "Join Battle" on an open room → `/instances/[id]`
 *      (verify status banner & player roster, click "Join Match") →
 *      `/instances/[id]/play` (verify live question card, answer selection,
 *      timer, and leaderboard).
 *   2. Non-participant access guard:
 *      A user who is neither the host nor a joined player is blocked from
 *      entering a `running` match on both `/instances/[id]` and
 *      `/instances/[id]/play` with "Match Already in Progress".
 */

import { expect, test } from "@playwright/test";

import type { BrowserContext, Page, Request } from "@playwright/test";

// ---------------------------------------------------------------------------
// Seed fixtures
// ---------------------------------------------------------------------------

const CURRENT_USER_ID = "0192f4d8-8888-7000-8000-000000000001";
const HOST_USER_ID = "0192f4d8-8888-7000-8000-000000000002";
const OTHER_PLAYER_ID = "0192f4d8-8888-7000-8000-000000000003";

const OPEN_INSTANCE_ID = "0192f4d8-9999-7000-8000-000000000001";
const RUNNING_OTHER_INSTANCE_ID = "0192f4d8-9999-7000-8000-000000000002";

const QUIZ_ID = "0192f4d8-1111-7000-8000-000000000201";
const QUIZ_VERSION_ID = "0192f4d8-1111-7000-8000-000000000202";
const QUIZ_SLUG = "multiplayer-arena-clash";
const QUIZ_TITLE = "Multiplayer Arena Clash";
const OTHER_QUIZ_TITLE = "Locked Championship Battle";
const BATTLE_ATTEMPT_ID = "0192f4d8-aaaa-7000-8000-000000000001";

const Q1_ID = "0192f4d8-bbbb-7000-8000-000000000001";
const Q1_OPT_A = "0192f4d8-cccc-7000-8000-000000000001";
const Q1_OPT_B = "0192f4d8-cccc-7000-8000-000000000002";
const Q1_OPT_C = "0192f4d8-cccc-7000-8000-000000000003";

const Q2_ID = "0192f4d8-bbbb-7000-8000-000000000002";
const Q2_OPT_A = "0192f4d8-cccc-7000-8000-000000000004";
const Q2_OPT_B = "0192f4d8-cccc-7000-8000-000000000005";
const Q2_OPT_C = "0192f4d8-cccc-7000-8000-000000000006";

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
      value: buildStubJwt(CURRENT_USER_ID),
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

type InstanceStatus = "open" | "countdown" | "running" | "finished" | "closed";

interface StubPlayer {
  instancePlayerId: string;
  instanceId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isVip: boolean;
  status: "joined" | "playing" | "finished";
  attemptId: string | null;
  joinedAt: string;
}

function makeHostPlayer(instanceId: string): StubPlayer {
  return {
    instancePlayerId: `ip-host-${instanceId}`,
    instanceId,
    userId: HOST_USER_ID,
    username: "arena_host",
    displayName: "Arena Host",
    avatarUrl: null,
    isVip: false,
    status: "joined",
    attemptId: null,
    joinedAt: "2026-12-20T03:00:00.000Z",
  };
}

function makeCurrentUserPlayer(instanceId: string): StubPlayer {
  return {
    instancePlayerId: `ip-me-${instanceId}`,
    instanceId,
    userId: CURRENT_USER_ID,
    username: "challenger_one",
    displayName: "Challenger One",
    avatarUrl: null,
    isVip: false,
    status: "joined",
    attemptId: BATTLE_ATTEMPT_ID,
    joinedAt: "2026-12-20T03:01:00.000Z",
  };
}

function makeOtherPlayer(instanceId: string): StubPlayer {
  return {
    instancePlayerId: `ip-other-${instanceId}`,
    instanceId,
    userId: OTHER_PLAYER_ID,
    username: "rival_player",
    displayName: "Rival Player",
    avatarUrl: null,
    isVip: false,
    status: "playing",
    attemptId: null,
    joinedAt: "2026-12-20T03:00:30.000Z",
  };
}

function makeQuizDetail() {
  return {
    quizId: QUIZ_ID,
    creatorId: HOST_USER_ID,
    title: QUIZ_TITLE,
    description: "Fast-paced multiplayer battle quiz.",
    slug: QUIZ_SLUG,
    requirements: null,
    imageUrl: null,
    categoryId: null,
    categoryName: "General Knowledge",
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
      durationMs: 300_000,
      passingScorePercent: 60,
      rewardXp: 75,
      creatorId: HOST_USER_ID,
      createdAt: "2026-07-01T00:00:00.000Z",
      publishedAt: "2026-07-02T00:00:00.000Z",
      archivedAt: null,
      updatedAt: "2026-07-02T00:00:00.000Z",
      questions: [
        {
          questionId: Q1_ID,
          quizVersionId: QUIZ_VERSION_ID,
          position: 1,
          questionText: "Which ocean is the largest on Earth?",
          imageUrl: null,
          createdAt: "2026-07-01T00:00:00.000Z",
          updatedAt: "2026-07-01T00:00:00.000Z",
          answerOptions: [
            {
              optionId: Q1_OPT_A,
              position: 1,
              value: "Pacific Ocean",
              createdAt: "2026-07-01T00:00:00.000Z",
            },
            {
              optionId: Q1_OPT_B,
              position: 2,
              value: "Atlantic Ocean",
              createdAt: "2026-07-01T00:00:00.000Z",
            },
            {
              optionId: Q1_OPT_C,
              position: 3,
              value: "Indian Ocean",
              createdAt: "2026-07-01T00:00:00.000Z",
            },
          ],
        },
        {
          questionId: Q2_ID,
          quizVersionId: QUIZ_VERSION_ID,
          position: 2,
          questionText: "How many continents are there on Earth?",
          imageUrl: null,
          createdAt: "2026-07-01T00:00:00.000Z",
          updatedAt: "2026-07-01T00:00:00.000Z",
          answerOptions: [
            {
              optionId: Q2_OPT_A,
              position: 1,
              value: "5",
              createdAt: "2026-07-01T00:00:00.000Z",
            },
            {
              optionId: Q2_OPT_B,
              position: 2,
              value: "6",
              createdAt: "2026-07-01T00:00:00.000Z",
            },
            {
              optionId: Q2_OPT_C,
              position: 3,
              value: "7",
              createdAt: "2026-07-01T00:00:00.000Z",
            },
          ],
        },
      ],
    },
  };
}

// ---------------------------------------------------------------------------
// Stateful API stub
// ---------------------------------------------------------------------------

interface StubMultiplayerHandle {
  requests: Request[];
  setOpenInstanceStatus: (status: InstanceStatus) => void;
}

async function stubMultiplayerFlow(page: Page): Promise<StubMultiplayerHandle> {
  const requests: Request[] = [];

  let openInstanceStatus: InstanceStatus = "open";
  let openInstancePlayers: StubPlayer[] = [makeHostPlayer(OPEN_INSTANCE_ID)];
  let openInstanceStartedAt: string | null = null;
  const submittedAnswers: Record<
    string,
    { questionId: string; selectedOptionId: string; answeredAt: string }
  > = {};

  const lockedRunningPlayers: StubPlayer[] = [
    { ...makeHostPlayer(RUNNING_OTHER_INSTANCE_ID), status: "playing" },
    makeOtherPlayer(RUNNING_OTHER_INSTANCE_ID),
  ];

  function buildOpenInstanceDetail() {
    return {
      instanceId: OPEN_INSTANCE_ID,
      hostUserId: HOST_USER_ID,
      hostUsername: "arena_host",
      hostDisplayName: "Arena Host",
      maxPlayers: 8,
      status: openInstanceStatus,
      difficulty: "medium",
      durationMs: 300_000,
      passingScorePercent: 60,
      rewardXp: 75,
      quizId: QUIZ_ID,
      quizTitle: QUIZ_TITLE,
      quizSlug: QUIZ_SLUG,
      createdAt: "2026-12-20T03:00:00.000Z",
      startedAt: openInstanceStartedAt,
      countdownStartedAt: null,
      closedAt: null,
      updatedAt: "2026-12-20T03:01:00.000Z",
      players: openInstancePlayers,
    };
  }

  function buildLockedRunningInstanceDetail() {
    return {
      instanceId: RUNNING_OTHER_INSTANCE_ID,
      hostUserId: HOST_USER_ID,
      hostUsername: "arena_host",
      hostDisplayName: "Arena Host",
      maxPlayers: 4,
      status: "running",
      difficulty: "hard",
      durationMs: 300_000,
      passingScorePercent: 70,
      rewardXp: 100,
      quizId: QUIZ_ID,
      quizTitle: OTHER_QUIZ_TITLE,
      quizSlug: QUIZ_SLUG,
      createdAt: "2026-12-20T02:50:00.000Z",
      startedAt: new Date().toISOString(),
      countdownStartedAt: null,
      closedAt: null,
      updatedAt: "2026-12-20T02:55:00.000Z",
      players: lockedRunningPlayers,
    };
  }

  page.on("request", (request) => {
    if (request.url().includes("/api/v1/")) {
      requests.push(request);
    }
  });

  // Abort Socket.IO handshake polling immediately so tests never hang on WS reconnects
  await page.route("**/socket.io/**", async (route) => {
    await route.abort("failed");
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
            userId: CURRENT_USER_ID,
            username: "challenger_one",
            email: "challenger@quizhub.test",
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
            userId: CURRENT_USER_ID,
            username: "challenger_one",
            displayName: "Challenger One",
            email: "challenger@quizhub.test",
            isVip: false,
          },
        }),
      });
      return;
    }

    // ── Instances directory ────────────────────────────────────────────
    if (pathname === "/api/v1/instances" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            {
              instanceId: OPEN_INSTANCE_ID,
              hostUserId: HOST_USER_ID,
              hostUsername: "arena_host",
              hostDisplayName: "Arena Host",
              maxPlayers: 8,
              status: openInstanceStatus,
              difficulty: "medium",
              durationMs: 300_000,
              quizId: QUIZ_ID,
              quizTitle: QUIZ_TITLE,
              quizSlug: QUIZ_SLUG,
              playerCount: openInstancePlayers.length,
              createdAt: "2026-12-20T03:00:00.000Z",
            },
            {
              instanceId: RUNNING_OTHER_INSTANCE_ID,
              hostUserId: HOST_USER_ID,
              hostUsername: "arena_host",
              hostDisplayName: "Arena Host",
              maxPlayers: 4,
              status: "running",
              difficulty: "hard",
              durationMs: 300_000,
              quizId: QUIZ_ID,
              quizTitle: OTHER_QUIZ_TITLE,
              quizSlug: QUIZ_SLUG,
              playerCount: lockedRunningPlayers.length,
              createdAt: "2026-12-20T02:50:00.000Z",
            },
          ],
          meta: {
            pagination: {
              kind: "cursor",
              limit: 20,
              nextCursor: null,
              hasNextPage: false,
            },
          },
        }),
      });
      return;
    }

    // ── Open instance detail, players, join, leave, leaderboard ────────
    if (pathname === `/api/v1/instances/${OPEN_INSTANCE_ID}` && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: buildOpenInstanceDetail(),
          meta: { timestamp: new Date().toISOString() },
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/instances/${OPEN_INSTANCE_ID}/players` &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: openInstancePlayers,
          meta: {
            pagination: {
              kind: "cursor",
              limit: 20,
              nextCursor: null,
              hasNextPage: false,
            },
          },
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/instances/${OPEN_INSTANCE_ID}/join` &&
      method === "POST"
    ) {
      if (!openInstancePlayers.some((p) => p.userId === CURRENT_USER_ID)) {
        openInstancePlayers = [
          ...openInstancePlayers,
          makeCurrentUserPlayer(OPEN_INSTANCE_ID),
        ];
      }
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          data: { message: "Joined the instance successfully" },
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/instances/${OPEN_INSTANCE_ID}/leave` &&
      method === "POST"
    ) {
      openInstancePlayers = openInstancePlayers.filter(
        (p) => p.userId !== CURRENT_USER_ID,
      );
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { message: "Left instance successfully" },
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/instances/${OPEN_INSTANCE_ID}/leaderboard` &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: openInstancePlayers.map((p, idx) => ({
            rank: idx + 1,
            instancePlayerId: p.instancePlayerId,
            userId: p.userId,
            username: p.username,
            displayName: p.displayName,
            avatarUrl: p.avatarUrl,
            status: p.status,
            scorePercent: p.userId === CURRENT_USER_ID ? 100 : 50,
            correctCount: p.userId === CURRENT_USER_ID ? 2 : 1,
            timeTakenMs: 5000,
          })),
          meta: {
            pagination: {
              kind: "cursor",
              limit: 20,
              nextCursor: null,
              hasNextPage: false,
            },
          },
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/instances/${OPEN_INSTANCE_ID}/finish-player` &&
      method === "POST"
    ) {
      openInstanceStatus = "finished";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { marked: true, allFinished: true, status: "finished" },
        }),
      });
      return;
    }

    // ── Locked running instance (for non-participant guard) ────────────
    if (
      pathname === `/api/v1/instances/${RUNNING_OTHER_INSTANCE_ID}` &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: buildLockedRunningInstanceDetail(),
          meta: { timestamp: new Date().toISOString() },
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/instances/${RUNNING_OTHER_INSTANCE_ID}/players` &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: lockedRunningPlayers,
          meta: {
            pagination: {
              kind: "cursor",
              limit: 20,
              nextCursor: null,
              hasNextPage: false,
            },
          },
        }),
      });
      return;
    }

    // ── Quiz detail & battle-linked attempt endpoints ──────────────────
    if (
      (pathname === `/api/v1/quizzes/${QUIZ_ID}` ||
        pathname === `/api/v1/quizzes/${QUIZ_SLUG}`) &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: makeQuizDetail() }),
      });
      return;
    }

    if (
      pathname === `/api/v1/quizzes/${QUIZ_ID}/attempts` &&
      method === "POST"
    ) {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            attemptId: BATTLE_ATTEMPT_ID,
            quizId: QUIZ_ID,
            quizVersionId: QUIZ_VERSION_ID,
            status: "started",
            startedAt: new Date().toISOString(),
          },
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/attempts/${BATTLE_ATTEMPT_ID}/answers` &&
      method === "GET"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: Object.values(submittedAnswers),
        }),
      });
      return;
    }

    if (
      pathname === `/api/v1/attempts/${BATTLE_ATTEMPT_ID}/answers` &&
      method === "POST"
    ) {
      const payload = JSON.parse(route.request().postData() ?? "{}") as {
        questionId?: string;
        selectedOptionId?: string;
      };
      const questionId = payload.questionId ?? "";
      const selectedOptionId = payload.selectedOptionId ?? "";
      const record = {
        questionId,
        selectedOptionId,
        answeredAt: new Date().toISOString(),
      };
      submittedAnswers[questionId] = record;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ data: record }),
      });
      return;
    }

    if (
      pathname === `/api/v1/attempts/${BATTLE_ATTEMPT_ID}/complete` &&
      method === "POST"
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            attemptId: BATTLE_ATTEMPT_ID,
            quizId: QUIZ_ID,
            status: "completed",
            scorePercent: 100,
            correctCount: 2,
            timeTakenMs: 5000,
            xpEarned: 75,
            finishedAt: new Date().toISOString(),
          },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: null }),
    });
  });

  return {
    requests,
    setOpenInstanceStatus(status: InstanceStatus) {
      openInstanceStatus = status;
      if (status === "running") {
        openInstanceStartedAt = new Date().toISOString();
        openInstancePlayers = openInstancePlayers.map((p) => ({
          ...p,
          status: "playing",
        }));
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe("Multiplayer room journey", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    await seedAuthCookie(context);
  });

  test("navigates from /instances directory to lobby, joins room, and plays live match", async ({
    page,
  }) => {
    const controller = await stubMultiplayerFlow(page);

    // 1. Directory page (/instances)
    await page.goto("/instances");
    await expect(page.getByTestId("instances-page")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: /Live Battles/i }),
    ).toBeVisible();

    const openCard = page.getByTestId(`instance-card-${OPEN_INSTANCE_ID}`);
    await expect(openCard).toBeVisible();
    await expect(openCard).toContainText(QUIZ_TITLE);
    await expect(openCard).toContainText("Open Lobby");

    // 2. Open the lobby (/instances/[id])
    await page.getByTestId(`join-instance-button-${OPEN_INSTANCE_ID}`).click();
    await page.waitForURL(
      (url) => url.pathname === `/instances/${OPEN_INSTANCE_ID}`,
    );

    await expect(page.getByTestId("instance-room-page")).toHaveAttribute(
      "data-state",
      "live",
    );
    await expect(page.getByTestId("instance-lobby")).toBeVisible();

    const statusBanner = page.getByTestId("instance-status-banner");
    await expect(statusBanner).toHaveAttribute("data-state", "open");
    await expect(statusBanner).toContainText(QUIZ_TITLE);
    await expect(statusBanner).toContainText("Open");

    const roster = page.getByTestId("player-roster");
    await expect(roster).toContainText("Arena Host");

    // 3. Join the match from the lobby CTA
    await page.getByTestId("join-cta").click();

    await expect(roster).toContainText("Challenger One");
    await expect(roster).toContainText("Ready for battle!");
    await expect(page.getByTestId("leave-cta")).toBeVisible();

    expect(
      controller.requests.some(
        (req) =>
          req.method() === "POST" &&
          req.url().includes(`/api/v1/instances/${OPEN_INSTANCE_ID}/join`),
      ),
    ).toBe(true);

    // 4. Transition room to running and enter live gameplay (/instances/[id]/play)
    controller.setOpenInstanceStatus("running");
    await page.goto(`/instances/${OPEN_INSTANCE_ID}/play`);

    await expect(page.getByTestId("instance-game-page")).toHaveAttribute(
      "data-state",
      "live",
    );
    await expect(page.getByTestId("instance-game-view")).toBeVisible();
    await expect(page.getByTestId("question-timer")).toBeVisible();
    await expect(page.getByTestId("leaderboard-entries")).toBeVisible();

    // Answer Question 1
    await expect(page.getByTestId("question-index")).toHaveText("Question 1/2");
    await expect(page.getByTestId("question-text")).toHaveText(
      "Which ocean is the largest on Earth?",
    );
    const q1Options = page.getByTestId("option-row");
    await expect(q1Options).toHaveCount(3);
    await q1Options.first().click();
    await expect(q1Options.first()).toHaveAttribute("aria-checked", "true");

    // Advance to Question 2 and answer
    await page.getByTestId("advance-question-btn").click();
    await expect(page.getByTestId("question-index")).toHaveText("Question 2/2");
    await expect(page.getByTestId("question-text")).toHaveText(
      "How many continents are there on Earth?",
    );
    await page.getByTestId("option-row").nth(2).click();
    await expect(page.getByText("2 / 2 answered")).toBeVisible();
    await expect(page.getByTestId("finish-battle-btn")).toBeEnabled();
  });

  test("guards running rooms against non-participants on both lobby and play routes", async ({
    page,
  }) => {
    await stubMultiplayerFlow(page);

    // Non-participant visiting /instances/[id] for a running match
    await page.goto(`/instances/${RUNNING_OTHER_INSTANCE_ID}`);
    await expect(page.getByTestId("instance-room-page")).toHaveAttribute(
      "data-state",
      "in-progress",
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "Match Already in Progress" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Browse Open Lobbies" }),
    ).toHaveAttribute("href", "/instances");

    // Non-participant visiting /instances/[id]/play directly
    await page.goto(`/instances/${RUNNING_OTHER_INSTANCE_ID}/play`);
    await expect(page.getByTestId("instance-game-page")).toHaveAttribute(
      "data-state",
      "in-progress",
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "Match Already in Progress" }),
    ).toBeVisible();
    await expect(page.getByTestId("instance-game-view")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Browse Open Lobbies" }),
    ).toHaveAttribute("href", "/instances");
  });
});
