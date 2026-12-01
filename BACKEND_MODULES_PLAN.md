# QuizHub Backend Modules Inventory & Phased Plan

> **Source scanned:** `/home/anhnguyen/Workspace/projects/WebProjects/quiz/quiz_backend/src/modules`
> **Global REST prefix:** `/api/v1`

## Scan Totals

| Metric | Count |
|---|---|
| Total module directories in `src/modules/` | **25** (24 API modules + 1 internal `email` module) |
| REST Controllers | **40** |
| HTTP Endpoints | **298** |
| WebSocket Gateways | **5** (`chat`, `coins`, `comment`, `instance`, `notification`) |
| GraphQL Resolvers | **2** (`quiz`, `user`) |

---

## Phase 1 — Identity, Profile & Media Foundation (47 endpoints -> 37 after `user` strip)

### 1. `auth` — 23 endpoints (Audited: 23/23 KEPT)
- **Module:** `quiz_backend/src/modules/auth/auth.module.ts`
- **Controller:** `auth/transport/controller/auth.controller.ts` (`@Controller('auth')`)
  - [x] `POST /auth/register` — KEPT
  - [x] `POST /auth/verify-email` — KEPT
  - [x] `POST /auth/resend-verification-email` — KEPT
  - [x] `POST /auth/login` — KEPT
  - [x] `POST /auth/oauth/google` — KEPT
  - [x] `GET /auth/oauth/accounts` — KEPT
  - [x] `POST /auth/oauth/google/link` — KEPT
  - [x] `DELETE /auth/oauth/google` — KEPT
  - [x] `POST /auth/refresh-token` — KEPT
  - [x] `POST /auth/logout` — KEPT
  - [x] `POST /auth/logout-all` — KEPT
  - [x] `GET /auth/sessions` — KEPT
  - [x] `DELETE /auth/sessions/others` — KEPT
  - [x] `DELETE /auth/sessions/:sessionId` — KEPT
  - [x] `GET /auth/security/dashboard` — KEPT
  - [x] `POST /auth/forgot-password` — KEPT
  - [x] `POST /auth/reset-password` — KEPT
  - [x] `POST /auth/change-password` — KEPT
  - [x] `GET /auth/me` — KEPT
  - [x] `GET /auth/check-email` — KEPT
  - [x] `GET /auth/check-username` — KEPT
  - [x] `POST /auth/verify-password` — KEPT
  - [x] `DELETE /auth/account` — KEPT

### 2. `user` — 21 -> 11 endpoints (Audited: 11 KEPT, 10 REST + GraphQL STRIPPED)
- **Module:** `quiz_backend/src/modules/user/user.module.ts`
- **Controller:** `user/transport/controller/user.controller.ts` (`@Controller('users')`)
  - [x] ~~`GET /users/me/recommended-quizzes`~~ — **STRIPPED**
  - [x] `GET /users/me/recently-played-quizzes` — KEPT
  - [x] `GET /users/me` — KEPT
  - [x] `GET /users/by-username/:username` — KEPT
  - [x] ~~`GET /users/me/summary`~~ — **STRIPPED**
  - [x] `GET /users/me/profile` — KEPT
  - [x] ~~`GET /users/me/badges`~~ — **STRIPPED**
  - [x] `GET /users/me/activity` — KEPT
  - [x] ~~`GET /users/me/tournaments`~~ — **STRIPPED**
  - [x] ~~`GET /users/me/tournament-history`~~ — **STRIPPED**
  - [x] ~~`GET /users/me/tournaments/analytics`~~ — **STRIPPED**
  - [x] `GET /users/me/ranking` — KEPT
  - [x] `GET /users/me/analytics` — KEPT
  - [x] `PATCH /users/me` — KEPT
  - [x] `PATCH /users/me/settings` — KEPT
  - [x] ~~`GET /users/:userId/quizzes/analytics`~~ — **STRIPPED** (+ deleted dead FE hook `useUserQuizAnalytics`)
  - [x] `GET /users/:userId/quizzes` — KEPT
  - [x] `GET /users/:userId/profile` — KEPT
  - [x] ~~`GET /users/:userId/badges`~~ — **STRIPPED**
  - [x] ~~`GET /users/:userId/tournament-history`~~ — **STRIPPED**
  - [x] ~~`GET /users/:userId/tournaments`~~ — **STRIPPED**
- **GraphQL:** ~~`user/graphql/user.graphql-resolver.ts`~~ — **STRIPPED** (deleted `graphql/` directory)

### 3. `upload` — 3 endpoints (Audited: 3/3 KEPT)
- **Module:** `quiz_backend/src/modules/upload/upload.module.ts`
- **Controller:** `upload/transport/controller/upload.controller.ts` (`@Controller({ path: 'uploads', version: '1' })`)
  - [x] `POST /uploads` — KEPT (active, uploads to Cloudflare R2 + binds ownership)
  - [x] `POST /uploads/sign` — KEPT (direct-to-R2 presigned flow, retained by user decision)
  - [x] `POST /uploads/:publicId/bind` — KEPT (pairs with `/uploads/sign`, retained by user decision)

---

## Phase 2 — Taxonomy, Quiz Catalog & Discovery (61 -> 54 endpoints, Phase 2 Complete)

### 4. `category` — 15 -> 14 endpoints (Audited: 14 KEPT, 1 STRIPPED, Related UI ADDED)
- **Module:** `quiz_backend/src/modules/category/category.module.ts`
- **Controller:** `category/transport/controllers/category.controller.ts` (`@Controller('categories')`, 13 endpoints)
  - [x] `GET /categories/popular` — KEPT
  - [x] `GET /categories/trending` — KEPT
  - [x] `GET /categories/:slug/quizzes` — KEPT
  - [x] `GET /categories/:slug/related` — KEPT (+ added `RelatedCategoriesStrip` UI on `CategoryDetailPage`)
  - [x] `GET /categories/:id/analytics` — KEPT
  - [x] `POST /categories/:id/follow` — KEPT
  - [x] `DELETE /categories/:id/follow` — KEPT
  - [x] `POST /categories/:id/restore` — KEPT
  - [x] `GET /categories` — KEPT
  - [x] ~~`GET /categories/:id`~~ — **STRIPPED** (+ removed dead FE `category-admin.service.ts#getCategory`)
  - [x] `GET /categories/:slug` — KEPT
  - [x] `POST /categories` — KEPT
  - [x] `PATCH /categories/:id` — KEPT
  - [x] `DELETE /categories/:id` — KEPT
- **Controller:** `category/transport/controllers/user-category.controller.ts` (1 endpoint)
  - [x] `GET /users/me/followed-categories` — KEPT

### 5. `tag` — 16 -> 14 endpoints (Audited: 14 KEPT, 2 STRIPPED)
- **Module:** `quiz_backend/src/modules/tag/tag.module.ts`
- **Controller:** `tag/transport/controllers/tag.controller.ts` (`@Controller('tags')`, 13 endpoints)
  - [x] `GET /tags/popular` — KEPT
  - [x] `GET /tags/trending` — KEPT
  - [x] ~~`GET /tags/by-slugs`~~ — **STRIPPED** (+ simplified FE `getTagBySlug` to call `GET /tags/:slug` directly)
  - [x] `GET /tags/:slug/quizzes` — KEPT
  - [x] `GET /tags/:slug/related` — KEPT
  - [x] `GET /tags/:id/analytics` — KEPT
  - [x] ~~`GET /tags/:id`~~ — **STRIPPED** (+ removed dead FE `tag-admin.service.ts#getTag`; unshadowed `GET /tags/:slug`)
  - [x] `POST /tags/:id/follow` — KEPT
  - [x] `DELETE /tags/:id/follow` — KEPT
  - [x] `POST /tags/:id/restore` — KEPT
  - [x] `GET /tags` — KEPT
  - [x] `GET /tags/:slug` — KEPT
  - [x] `POST /tags` — KEPT
  - [x] `PATCH /tags/:id` — KEPT
  - [x] `DELETE /tags/:id` — KEPT
- **Controller:** `tag/transport/controllers/user-tag.controller.ts` (1 endpoint)
  - [x] `GET /users/me/followed-tags` — KEPT

### 6. `quiz` — 28 -> 24 endpoints (Audited: 24 KEPT, 4 REST + GraphQL STRIPPED)
- **Module:** `quiz_backend/src/modules/quiz/quiz.module.ts`
- **Controller:** `quiz/transport/controller/quiz.controller.ts` (`@Controller('quizzes')`, 23 endpoints)
  - [x] `POST /quizzes` — KEPT
  - [x] `GET /quizzes` — KEPT
  - [x] `GET /quizzes/me` — KEPT
  - [x] `GET /quizzes/me/drafts` — KEPT
  - [x] `GET /quizzes/me/published` — KEPT
  - [x] `GET /quizzes/trending` — KEPT
  - [x] `GET /quizzes/popular` — KEPT
  - [x] `GET /quizzes/me/analytics` — KEPT
  - [x] ~~`GET /quizzes/featured`~~ — **STRIPPED**
  - [x] `GET /quizzes/:id` — KEPT
  - [x] ~~`GET /quizzes/:id/stats`~~ — **STRIPPED**
  - [x] ~~`GET /quizzes/:id/stats/history`~~ — **STRIPPED**
  - [x] ~~`GET /quizzes/:id/preview`~~ — **STRIPPED**
  - [x] `GET /quizzes/:id/aggregate` — KEPT
  - [x] `GET /quizzes/:slug/related` — KEPT
  - [x] `PATCH /quizzes/:id` — KEPT
  - [x] `DELETE /quizzes/:id` — KEPT
  - [x] `POST /quizzes/:id/versions` — KEPT
  - [x] `GET /quizzes/:id/versions` — KEPT
  - [x] `GET /quizzes/:id/versions/:versionId` — KEPT
  - [x] `PATCH /quizzes/:id/versions/:versionId` — KEPT
  - [x] `POST /quizzes/:id/versions/:versionId/publish` — KEPT
  - [x] `DELETE /quizzes/:id/versions/:versionId` — KEPT
  - [x] `POST /quizzes/:id/versions/:versionId/questions` — KEPT
  - [x] `POST /quizzes/:id/versions/:versionId/questions/bulk` — KEPT
  - [x] `PATCH /quizzes/:id/versions/:versionId/questions/:questionId` — KEPT
  - [x] `DELETE /quizzes/:id/versions/:versionId/questions/:questionId` — KEPT
- **Controller:** `quiz/transport/controller/quiz-admin.controller.ts` (`@Controller({ path: 'admin/quizzes', version: '1' })`, 1 endpoint)
  - [x] `PATCH /admin/quizzes/:id` — KEPT
- **GraphQL:** ~~`quiz/graphql/quiz.graphql-resolver.ts`~~ — **STRIPPED** (deleted `quiz/graphql/` & detached `GraphQLModule` from `AppModule`)

### 7. `home` — 1 endpoint (Audited: 1/1 KEPT)
- **Module:** `quiz_backend/src/modules/home/home.module.ts`
- **Controller:** `home/transport/controller/home.controller.ts` (`@Controller('home')`)
  - [x] `GET /home` — KEPT

### 8. `search` — 1 endpoint (Audited: 1/1 KEPT)
- **Module:** `quiz_backend/src/modules/search/search.module.ts`
- **Controller:** `search/transport/search.controller.ts` (`@Controller('search')`)
  - [x] `GET /search` — KEPT

---

## Phase 3 — Core Gameplay, History & Personalization (35 -> 26 endpoints, Phase 3 Complete)

### 9. `attempt` — 14 -> 10 endpoints (Audited: 10 KEPT, 4 STRIPPED, Stats UI ADDED)
- **Module:** `quiz_backend/src/modules/attempt/attempt.module.ts`
- **Controller:** `attempt/transport/controller/attempt.controller.ts` (9 endpoints)
  - [x] `POST /quizzes/:quizId/attempts` — KEPT
  - [x] `GET /attempts/:attemptId` — KEPT
  - [x] `POST /attempts/:attemptId/answers` — KEPT
  - [x] `DELETE /attempts/:attemptId/answers/:questionId` — KEPT
  - [x] `POST /attempts/:attemptId/abandon` — KEPT
  - [x] `POST /attempts/:attemptId/complete` — KEPT
  - [x] `GET /users/me/attempts` — KEPT
  - [x] ~~`GET /users/me/attempts/stats`~~ — **STRIPPED** (+ removed dead FE `getMyAttemptStats`)
  - [x] `GET /attempts/:attemptId/answers` — KEPT
  - [x] ~~`GET /attempts/:attemptId/analytics`~~ — **STRIPPED** (+ removed dead FE `getAttemptAnalytics`)
  - [x] `GET /attempts/:attemptId/review` — KEPT
- **Controller:** `attempt/transport/controller/quiz-history.controller.ts` (`@Controller('users/me/quiz-history')`, 1 endpoint)
  - [x] ~~`GET /users/me/quiz-history`~~ — **STRIPPED**
  - [x] `GET /users/me/quiz-history/stats` — KEPT (+ added `QuizHistoryStatsStrip` UI on `QuizHistoryPage`)
  - [x] ~~`GET /users/me/quiz-history/export`~~ — **STRIPPED**

### 10. `bookmark` — 16 -> 13 endpoints (Audited: 13 KEPT, 3 STRIPPED, Search & Recent UI ADDED)
- **Module:** `quiz_backend/src/modules/bookmark/bookmark.module.ts`
- **Controller:** `bookmark/transport/controller/bookmark.controller.ts` (`@Controller('bookmarks')`)
  - [x] `GET /bookmarks/search` — KEPT (+ added `BookmarksSearchSection` UI on `BookmarksDashboardPage`)
  - [x] `GET /bookmarks/recent` — KEPT (+ added `RecentBookmarksSection` UI on `BookmarksDashboardPage`)
  - [x] `GET /bookmarks/quizzes/:quizId/status` — KEPT
  - [x] `GET /bookmarks/collections` — KEPT
  - [x] `POST /bookmarks/collections` — KEPT
  - [x] `GET /bookmarks/collections/:collectionId` — KEPT
  - [x] `GET /bookmarks/collections/:collectionId/analytics` — KEPT
  - [x] `POST /bookmarks/collections/:collectionId/quizzes` — KEPT
  - [x] `POST /bookmarks/collections/:collectionId/quizzes/bulk` — KEPT
  - [x] `DELETE /bookmarks/collections/:collectionId/quizzes/bulk` — KEPT
  - [x] `DELETE /bookmarks/collections/:collectionId/quizzes/:quizId` — KEPT
  - [x] ~~`PATCH /bookmarks/collections/:collectionId/quizzes/:quizId`~~ — **STRIPPED**
  - [x] ~~`POST /bookmarks/collections/:collectionId/move`~~ — **STRIPPED**
  - [x] `PATCH /bookmarks/collections/:collectionId` — KEPT
  - [x] ~~`GET /bookmarks/me/stats`~~ — **STRIPPED**
  - [x] `DELETE /bookmarks/collections/:collectionId` — KEPT

### 11. `daily-challenge` — 5 -> 3 endpoints (Audited: 3 KEPT, 2 STRIPPED)
- **Module:** `quiz_backend/src/modules/daily-challenge/daily-challenge.module.ts`
- **Controller:** `daily-challenge/transport/controller/daily-challenge.controller.ts` (`@Controller('daily-challenge')`)
  - [x] `GET /daily-challenge/today` — KEPT
  - [x] `GET /daily-challenge/history` — KEPT
  - [x] ~~`GET /daily-challenge/leaderboard`~~ — **STRIPPED**
  - [x] ~~`GET /daily-challenge/history/categories`~~ — **STRIPPED** (+ removed dead FE `getDailyChallengeCategoryBreakdown` & spec)
  - [x] `POST /daily-challenge/answer` — KEPT

---

## Phase 4 — Community Feedback & Content Moderation (32 -> 24 endpoints + 1 WS, Phase 4 Complete)

### 12. `comment` — 14 -> 12 endpoints + WebSocket (Audited: 12 + WS KEPT, 2 STRIPPED)
- **Module:** `quiz_backend/src/modules/comment/comment.module.ts`
- **Controller:** `comment/transport/controller/comment.controller.ts` (`@Controller('comments')`, 8 endpoints)
  - [x] `GET /comments/:commentId` — KEPT
  - [x] `PATCH /comments/:commentId` — KEPT
  - [x] `DELETE /comments/:commentId` — KEPT
  - [x] `PUT /comments/:commentId/vote` — KEPT
  - [x] `DELETE /comments/:commentId/vote` — KEPT
  - [x] `POST /comments/:commentId/reports` — KEPT
  - [x] `POST /comments/:commentId/hide` — KEPT
  - [x] `POST /comments/:commentId/restore` — KEPT
- **Controller:** `comment/transport/controller/quiz-comment.controller.ts` (`@Controller('quizzes')`, 2 endpoints)
  - [x] `GET /quizzes/:quizId/comments` — KEPT
  - [x] `POST /quizzes/:quizId/comments` — KEPT
- **Controller:** `comment/transport/controller/report.controller.ts` (`@Controller('comments/reports')`, 2 endpoints)
  - [x] `GET /comments/reports` — KEPT
  - [x] `POST /comments/reports/:reportId/review` — KEPT
- **Controller:** ~~`comment/transport/controller/user-comment.controller.ts`~~ — **DELETED**
  - [x] ~~`GET /users/me/comments`~~ — **STRIPPED**
  - [x] ~~`GET /users/:userId/comments`~~ — **STRIPPED**
- **Gateway:** `comment/transport/gateway/comment.gateway.ts` — KEPT (active via `useCommentRealtime`)

### 13. `review` — 18 -> 12 endpoints (Audited: 12 KEPT, 6 STRIPPED)
- **Module:** `quiz_backend/src/modules/review/review.module.ts`
- **Controller:** `review/transport/controller/quiz-review.controller.ts` (`@Controller('quizzes')`, 4 endpoints)
  - [x] `POST /quizzes/:quizId/reviews` — KEPT
  - [x] `GET /quizzes/:quizId/reviews` — KEPT
  - [x] ~~`GET /quizzes/:quizId/reviews/stats`~~ — **STRIPPED**
  - [x] ~~`GET /quizzes/:quizId/reviews/analytics`~~ — **STRIPPED**
  - [x] `PATCH /quizzes/:quizId/reviews` — KEPT
  - [x] `DELETE /quizzes/:quizId/reviews` — KEPT
- **Controller:** `review/transport/controller/review.controller.ts` (`@Controller('reviews')`, 3 endpoints)
  - [x] ~~`GET /reviews/me`~~ — **STRIPPED**
  - [x] `POST /reviews/:reviewId/helpful` — KEPT
  - [x] `DELETE /reviews/:reviewId/helpful` — KEPT
  - [x] ~~`POST /reviews/:reviewId/report`~~ — **STRIPPED**
  - [x] `GET /reviews/:reviewId` — KEPT
- **Controller:** `review/transport/controller/user-review.controller.ts` (`@Controller('users')`, 2 endpoints)
  - [x] `GET /users/me/reported-reviews` — KEPT (+ added `ReportedReviewsTab` UI on `MyProfilePageContent`)
  - [x] ~~`GET /users/me/reviews`~~ — **STRIPPED**
  - [x] `GET /users/me/reviews/:quizId` — KEPT
  - [x] ~~`GET /users/:userId/reviews`~~ — **STRIPPED**
- **Controller:** `review/transport/controller/admin-review.controller.ts` (`@Controller('admin')`, 3 endpoints)
  - [x] `GET /admin/reviews/reports` — KEPT
  - [x] `PATCH /admin/reviews/reports/:reportId` — KEPT
  - [x] `DELETE /admin/reviews/:reviewId` — KEPT

---

## Phase 5 — Social Graph, Chat & Notifications (37 -> 31 endpoints + 2 WS, Phase 5 Complete)

### 14. `social` — 17 -> 15 endpoints (Audited: 15 KEPT, 2 STRIPPED)
- **Module:** `quiz_backend/src/modules/social/social.module.ts`
- **Controller:** `social/transport/controller/social.controller.ts` (`@Controller('social')`)
  - [x] `GET /social/search/suggestions` — KEPT
  - [x] `GET /social/users/search` — KEPT
  - [x] `GET /social/friends/leaderboard` — KEPT
  - [x] `POST /social/friend-requests/:userId` — KEPT
  - [x] ~~`ALL /social/friend-request`~~ — **STRIPPED** (deprecated 405 stub)
  - [x] `GET /social/friend-requests/incoming` — KEPT
  - [x] `GET /social/friend-requests/outgoing` — KEPT
  - [x] `POST /social/friend-requests/:friendshipId/respond` — KEPT
  - [x] `DELETE /social/friend-requests/:friendshipId` — KEPT
  - [x] `GET /social/friends/:userId` — KEPT
  - [x] `DELETE /social/friends/:userId` — KEPT
  - [x] `GET /social/users/:userId/mutual-friends` — KEPT
  - [x] `POST /social/block/:userId` — KEPT
  - [x] `DELETE /social/block/:userId` — KEPT
  - [x] `GET /social/blocked` — KEPT
  - [x] `GET /social/relationship/:userId` — KEPT
  - [x] ~~`GET /social/counts`~~ — **STRIPPED** (+ deleted dead FE `useSocialCounts.ts` & `getSocialCounts`)

### 15. `chat` — 7 endpoints + WebSocket (Audited: 7/7 + WS KEPT)
- **Module:** `quiz_backend/src/modules/chat/chat.module.ts`
- **Controller:** `chat/transport/controller/chat.controller.ts` (`@Controller('chat')`)
  - [x] `GET /chat/conversations` — KEPT
  - [x] `POST /chat/conversations/with/:friendId` — KEPT
  - [x] `GET /chat/conversations/:conversationId/messages` — KEPT
  - [x] `POST /chat/conversations/:conversationId/messages` — KEPT
  - [x] `POST /chat/conversations/:conversationId/read` — KEPT
  - [x] `DELETE /chat/messages/:messageId` — KEPT
  - [x] `GET /chat/unread-count` — KEPT
- **Gateway:** `chat/transport/gateway/chat.gateway.ts` — KEPT (active via `useChatSocket`)

### 16. `notification` — 13 -> 9 endpoints + WebSocket (Audited: 9 + WS KEPT, 4 STRIPPED)
- **Module:** `quiz_backend/src/modules/notification/notification.module.ts`
- **Controller:** `notification/transport/controller/notification.controller.ts` (`@Controller('notifications')`)
  - [x] `GET /notifications` — KEPT
  - [x] `GET /notifications/unread-count` — KEPT
  - [x] ~~`GET /notifications/analytics`~~ — **STRIPPED**
  - [x] `GET /notifications/preferences` — KEPT
  - [x] `PATCH /notifications/preferences` — KEPT
  - [x] ~~`GET /notifications/:notificationId`~~ — **STRIPPED**
  - [x] `POST /notifications/:notificationId/read` — KEPT
  - [x] `POST /notifications/:notificationId/unread` — KEPT
  - [x] `POST /notifications/read-all` — KEPT
  - [x] ~~`DELETE /notifications/read-all`~~ — **STRIPPED**
  - [x] ~~`DELETE /notifications/all`~~ — **STRIPPED**
  - [x] `DELETE /notifications` — KEPT
  - [x] `DELETE /notifications/:notificationId` — KEPT
- **Gateway:** `notification/transport/gateway/notification.gateway.ts` — KEPT (active via `useNotificationSocket`)

---

## Phase 6 — Live Multiplayer, Tournaments & Gamification (68 -> 52 endpoints + 2 WS, Phase 6 Complete)

### 17. `instance` — 12 endpoints + WebSocket (`/instances`) (Audited: 12/12 + WS KEPT)
- **Module:** `quiz_backend/src/modules/instance/instance.module.ts`
- **Controller:** `instance/transport/controller/instance.controller.ts` (`@Controller('instances')`)
  - [x] `POST /instances` — KEPT
  - [x] `GET /instances` — KEPT
  - [x] `GET /instances/:id/players` — KEPT
  - [x] `GET /instances/:id` — KEPT
  - [x] `POST /instances/:id/join` — KEPT
  - [x] `POST /instances/:id/start` — KEPT
  - [x] `POST /instances/:id/close` — KEPT
  - [x] `POST /instances/:id/countdown` — KEPT
  - [x] `POST /instances/:id/countdown/cancel` — KEPT
  - [x] `POST /instances/:id/leave` — KEPT
  - [x] `POST /instances/:id/finish-player` — KEPT
  - [x] `GET /instances/:id/leaderboard` — KEPT
- **Gateway:** `instance/transport/gateway/instance.gateway.ts` — KEPT (active via `useInstanceSocket` / `useInstanceGameSocket`)

### 18. `tournament` — 20 -> 12 endpoints (Audited: 12 KEPT, 8 STRIPPED, Rounds Admin + Player UI ADDED)
- **Module:** `quiz_backend/src/modules/tournament/tournament.module.ts`
- **Controller:** `tournament/transport/controller/tournament.controller.ts` (`@Controller('tournaments')`)
  - [x] `POST /tournaments` — KEPT
  - [x] `POST /tournaments/:id/rounds` — KEPT (+ added `TournamentRoundsAdminPanel` in `TournamentEditForm`)
  - [x] `GET /tournaments` — KEPT
  - [x] ~~`GET /tournaments/upcoming`~~ — **STRIPPED**
  - [x] ~~`GET /tournaments/active`~~ — **STRIPPED**
  - [x] ~~`GET /tournaments/completed`~~ — **STRIPPED**
  - [x] ~~`GET /tournaments/:id/related`~~ — **STRIPPED**
  - [x] `GET /tournaments/:id/stats` — KEPT
  - [x] ~~`GET /tournaments/:id/winners`~~ — **STRIPPED**
  - [x] `GET /tournaments/:id` — KEPT
  - [x] `GET /tournaments/:id/participants` — KEPT
  - [x] `PATCH /tournaments/:id` — KEPT
  - [x] `DELETE /tournaments/:id` — KEPT
  - [x] ~~`POST /tournaments/:id/cancel`~~ — **STRIPPED**
  - [x] `POST /tournaments/:id/register` — KEPT
  - [x] `GET /tournaments/:id/leaderboard` — KEPT
  - [x] ~~`GET /tournaments/:id/my-standing`~~ — **STRIPPED**
  - [x] `POST /tournaments/:id/rounds/:roundId/attempts` — KEPT (+ added `TournamentRoundsSection` & Play Round CTA on `TournamentDetailPage`)
  - [x] ~~`DELETE /tournaments/:id/register`~~ — **STRIPPED**
  - [x] `POST /tournaments/:id/withdraw` — KEPT

### 19. `ranking` — 20 -> 15 endpoints (Audited: 15 KEPT, 5 STRIPPED)
- **Module:** `quiz_backend/src/modules/ranking/ranking.module.ts`
- **Controller:** `ranking/transport/controller/ranking.controller.ts` (`@Controller('leaderboard')`, 12 endpoints)
  - [x] `GET /leaderboard` — KEPT
  - [x] ~~`GET /leaderboard/cursor`~~ — **STRIPPED**
  - [x] `GET /leaderboard/distribution` — KEPT
  - [x] `GET /leaderboard/top-movers` — KEPT
  - [x] `GET /leaderboard/recent-winners` — KEPT
  - [x] `GET /leaderboard/me` — KEPT
  - [x] ~~`GET /leaderboard/me/rank`~~ — **STRIPPED**
  - [x] `GET /leaderboard/me/percentile` — KEPT
  - [x] `GET /leaderboard/me/milestones` — KEPT
  - [x] `GET /leaderboard/me/nearby` — KEPT
  - [x] `GET /leaderboard/me/movement` — KEPT
  - [x] ~~`GET /leaderboard/me/peak-ranks`~~ — **STRIPPED**
  - [x] `GET /leaderboard/me/history` — KEPT
  - [x] `GET /leaderboard/:userId` — KEPT
  - [x] `GET /leaderboard/:userId/history` — KEPT
  - [x] ~~`GET /leaderboard/:userId/rank`~~ — **STRIPPED**
- **Controller:** `ranking/transport/controller/ranking-admin.controller.ts` (`@Controller('admin/ranking')`, 3 endpoints)
  - [x] ~~`GET /admin/ranking/status`~~ — **STRIPPED**
  - [x] `POST /admin/ranking/recalculate` — KEPT
  - [x] `POST /admin/ranking/reset` — KEPT
  - [x] `POST /admin/ranking/consistency-check` — KEPT

### 20. `achievement` — 10 -> 8 endpoints (Audited: 8 KEPT, 2 STRIPPED)
- **Module:** `quiz_backend/src/modules/achievement/achievement.module.ts`
- **Controller:** `achievement/transport/controller/achievement.controller.ts` (`@Controller('achievements')`, 6 endpoints)
  - [x] `GET /achievements/badges` — KEPT
  - [x] `GET /achievements/me/badges` — KEPT
  - [x] `GET /achievements/badges/:badgeId` — KEPT
  - [x] `DELETE /achievements/users/:userId/badges/:badgeId` — KEPT
  - [x] `GET /achievements/users/:userId/achievements` — KEPT
  - [x] ~~`GET /achievements/users/me/badges/:badgeId/progress`~~ — **STRIPPED**
  - [x] `GET /achievements/users/me/achievements/history` — KEPT
  - [x] ~~`GET /achievements/users/me/badges/analytics`~~ — **STRIPPED**
- **Controller:** `achievement/transport/controller/achievement-admin.controller.ts` (`@Controller('admin/achievements')`, 2 endpoints)
  - [x] `POST /admin/achievements/reevaluate/:userId` — KEPT
  - [x] `GET /admin/achievements/reevaluate/:userId/history` — KEPT

### 21. `coins` — 6 -> 5 endpoints + WebSocket (Audited: 5 + WS KEPT, 1 STRIPPED)
- **Module:** `quiz_backend/src/modules/coins/coin.module.ts`
- **Controller:** `coins/transport/controller/coin.controller.ts` (5 endpoints)
  - [x] `GET /users/me/wallet` — KEPT
  - [x] `GET /users/me/coin-transactions` — KEPT
  - [x] `POST /coins/tip` — KEPT
  - [x] `POST /coins/flair` — KEPT
  - [x] `POST /coins/suppress-recommended` — KEPT
- **Controller:** ~~`coins/transport/controller/coin-admin.controller.ts`~~ — **DELETED**
  - [x] ~~`POST /admin/coins/adjust`~~ — **STRIPPED**
- **Gateway:** `coins/transport/gateway/coin.gateway.ts` — KEPT (active via `useCoinSocket`)

---

## Phase 7 — Admin Operations, Support & Observability (18 -> 16 endpoints, Phase 7 Complete)

### 22. `admin` — 11 -> 10 endpoints (Audited: 10 KEPT, 1 STRIPPED)
- **Module:** `quiz_backend/src/modules/admin/admin.module.ts`
- **Controller:** `admin/admin-dashboard.controller.ts` (`@Controller('admin')`, 1 endpoint)
  - [x] `GET /admin/stats` — KEPT
- **Controller:** `admin/admin-user.controller.ts` (`@Controller('admin/users')`, 7 endpoints)
  - [x] `GET /admin/users` — KEPT
  - [x] `POST /admin/users` — KEPT
  - [x] ~~`GET /admin/users/:userId`~~ — **STRIPPED**
  - [x] `PATCH /admin/users/:userId/role` — KEPT
  - [x] `DELETE /admin/users/:userId` — KEPT
  - [x] `GET /admin/users/:userId/roles` — KEPT
  - [x] `POST /admin/users/:userId/roles` — KEPT
  - [x] `DELETE /admin/users/:userId/roles/:role` — KEPT
- **Controller:** `admin/admin-audit.controller.ts` (`@Controller('admin/audit')`, 2 endpoints)
  - [x] `GET /admin/audit/search` — KEPT
  - [x] `GET /admin/audit/export` — KEPT

### 23. `support` — 5 -> 4 endpoints (Audited: 4 KEPT, 1 STRIPPED)
- **Module:** `quiz_backend/src/modules/support/support.module.ts`
- **Controller:** `support/transport/controller/support.controller.ts` (`@Controller('support')`)
  - [x] `GET /support/info` — KEPT
  - [x] `GET /support/faqs` — KEPT
  - [x] `GET /support/articles` — KEPT
  - [x] ~~`GET /support/articles/:slug`~~ — **STRIPPED** (+ removed dead FE `support.service.ts#getSupportArticle`)
  - [x] `POST /support/contact` — KEPT

### 24. `health` — 2 endpoints (Audited: 2/2 KEPT — Infra/Ops)
- **Module:** `quiz_backend/src/modules/health/health.module.ts`
- **Controller:** `health/health.controller.ts` (`@Controller('health')`, 1 endpoint)
  - [x] `GET /health` — KEPT
- **Controller:** `health/metrics.controller.ts` (`@Controller('metrics')`, 1 endpoint)
  - [x] `GET /metrics` — KEPT

---

## Internal Infrastructure Module (No HTTP Surface)

- **`email`** — `quiz_backend/src/modules/email/email.module.ts` (0 endpoints — internal transactional email delivery used by `auth`, `notification`, and `support`).
