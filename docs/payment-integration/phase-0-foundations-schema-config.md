# Phase 0: Foundations, Schema, Middleware & Configuration

> **Parent:** [MASTER_PLAN.md](./MASTER_PLAN.md)  
> **Next:** [phase-1-domain-and-gateways.md](./phase-1-domain-and-gateways.md)  
> **Status:** 🟡 Code Complete (Pending live PostgreSQL `db:migrate` & `db:seed:foundation` run)  
> **Dependencies:** None

---

## Objective

Establish the database schema, PostgreSQL sequence, enums, raw-body middleware support, RBAC permissions, RFC 7807 error mappings, validated environment configuration, and foundation seeds with zero user-facing impact and zero regressions to existing functionality.

---

## Tasks

### 1. Database Schema & Migrations (`quiz_backend`)
- [x] Extend `coinReason` in `src/core/database/schema/shared/enums.ts` with `'COIN_PACK_PURCHASE'` and `'COIN_PACK_REFUND'`.
- [x] Extend `notificationType` in `src/core/database/schema/shared/enums.ts` with `'payment_succeeded'`, `'payment_refunded'`, and `'payment_action_required'` (and register in `NOTIFICATION_TYPE_CATEGORY`).
- [x] Add payment PostgreSQL enums (`payment_provider`, `payment_product_type`, `payment_checkout_mode`, `payment_order_status`, `payment_attempt_status`, `payment_refund_method`, `payment_refund_status`, `payment_webhook_status`) to `shared/enums.ts`.
- [x] Create `src/core/database/schema/payment/schema.ts` & `relations.ts` defining:
  - `payment_products`
  - `payment_orders` (with `UNIQUE (user_id, idempotency_key)`, `CHECK (refunded_amount_minor <= amount_minor)`, `ON DELETE RESTRICT` FKs)
  - `payment_attempts` (with partial unique indexes: 1 active attempt per order, 1 succeeded attempt per order, unique `(provider, provider_order_code)`, unique `(provider, provider_payment_id)`)
  - `payment_refunds`
  - `payment_webhook_events` (with `UNIQUE (provider, provider_event_id)`)
- [x] Export payment schema from `src/core/database/schema/index.ts`.
- [x] Generate Drizzle migration (`src/core/database/migrations/0004_chubby_puma.sql`) including `CREATE SEQUENCE "public"."payment_provider_order_code_seq" START WITH 100001`.
- [ ] Run `pnpm db:migrate` and verify constraints/indexes in Postgres *(blocked: local Postgres/Docker daemon not running during this session)*.

### 2. HTTP Middleware Plumbing (`quiz_backend`)
- [x] Update `src/main.ts` `express.json({ limit: '1mb' })` to include a `verify` callback attaching `req.rawBody = buf` (+ `src/types/express-raw-body.d.ts`).
- [x] Add `@SkipResponseEnvelope()` metadata decorator and honor it in `src/common/interceptors/response-format.interceptor.ts` (+ unit test `response-format.interceptor.spec.ts`).

### 3. Configuration & Secrets Hygiene (`quiz_backend`)
- [x] Create `src/core/config/payment.config.ts` and register it in `src/core/config/index.ts` and `src/app.module.ts`.
- [x] Add strict boot validation in `src/core/config/env.validation.ts` (+ `env.validation.payment.spec.ts`) for all payment keys and production `fake` refusal.
- [x] Update `quiz_backend/.env.example` with all new keys and safe placeholders.
- [x] Add payment secret/signature header & body paths to Pino `REDACT_PATHS` in `src/core/logger/pino.config.ts`.

### 4. RBAC Permissions, Error Codes & Foundation Seed
- [x] Add `PAYMENT_READ`, `PAYMENT_REFUND`, and `PAYMENT_CATALOG_MANAGE` to `src/common/authorization/permissions.ts` (mirroring ADR-0033 permission split) and assign to `admin` role.
- [x] Register `PAYMENT_*` domain error codes in `src/common/errors/problem-code-mappings/payment.problem-codes.ts` and wire into `problem-code-mapping.ts`.
- [x] Add `src/commands/seed/foundation/payment-product.seed.ts` (Starter / Popular / Champion VND packs + inactive 2,000 VND Canary pack) and wire into `src/commands/seed/foundation/index.ts` and `src/commands/seed/index.ts`.

---

## Files / Modules Likely Affected

- `quiz_backend/src/core/database/schema/shared/enums.ts`
- `quiz_backend/src/core/database/schema/payment/schema.ts` *(new)*
- `quiz_backend/src/core/database/schema/index.ts`
- `quiz_backend/drizzle/*` *(new migration)*
- `quiz_backend/src/main.ts`
- `quiz_backend/src/common/interceptors/response-format.interceptor.ts`
- `quiz_backend/src/core/config/payment.config.ts` *(new)*
- `quiz_backend/src/core/config/env.validation.ts`
- `quiz_backend/src/core/logger/*`
- `quiz_backend/src/common/authorization/permissions.ts`
- `quiz_backend/src/common/errors/problem-code-mappings/*`
- `quiz_backend/src/commands/seed/foundation/payment-product.seed.ts` *(new)*
- `quiz_backend/.env.example`

---

## Expected Outcome

Database tables, partial unique indexes, sequence, RBAC permissions, raw-body capture, and env validation are in place and tested; backend boots cleanly in dev/test and rejects unsafe prod misconfigurations.

---

## Acceptance Criteria

- [ ] `pnpm db:migrate` applies cleanly on a fresh database and rolls forward with zero warnings *(run once PostgreSQL is started)*.
- [ ] `pnpm db:seed:foundation` idempotently seeds default VND coin packs *(run once PostgreSQL is started)*.
- [x] Booting with `NODE_ENV=production` and `PAYMENT_GATEWAY_ADAPTER=fake` throws a clear validation error before listening (verified in `env.validation.payment.spec.ts`).
- [x] All existing `quiz_backend` unit tests (`pnpm test` — 185/185 suites, 1,457 tests) and production build (`pnpm build` + `tsc -p tsconfig.build.json --noEmit`) pass with 0 regressions.

---

## Potential Risks

- **Express `rawBody` middleware side effects:** Adding a `verify` hook to `express.json` must not break GraphQL (`/graphql`) or large JSON payloads (`1mb` limit). Verify existing GraphQL & upload tests pass.
- **Drizzle enum migration ordering:** Adding values to existing Postgres enums (`coin_reason`, `notification_type`) requires `ALTER TYPE ... ADD VALUE` statements outside transactional blocks if Postgres version/migration runner wraps them — verify migration runs cleanly via `pnpm db:migrate`.
