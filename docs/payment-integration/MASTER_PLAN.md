# QuizHub Payment Integration — Master Plan & Tracker

> **Status:** All Engineering Phases (0–5 Artifacts) Complete — Ready for Live DB Migrate/Seed & Staging/Production PayOS Cutover  
> **Scope:** `quiz_backend` (NestJS 12 / Drizzle / PostgreSQL 18 / Redis 8) + `quiz_frontend` (Next.js 16 / React 19 / Orval / TanStack Query / Socket.IO)  
> **Primary Phase 1 Gateway:** PayOS (VietQR, `VND`) behind `PaymentGatewayPort`  
> **Phase 2 Extension Seam:** Stripe / Paddle (`USD`, auto-renewing Pro subscriptions)

---

## Progress Tracker

| Phase | Document | Scope | Dependencies | Status |
|---|---|---|---|---|
| **Phase 0** | [phase-0-foundations-schema-config.md](./phase-0-foundations-schema-config.md) | Schema, enums, sequence, `rawBody`, env validation, RBAC, seeds | None | 🟡 Code Complete (Pending live PG migrate/seed) |
| **Phase 1** | [phase-1-domain-and-gateways.md](./phase-1-domain-and-gateways.md) | State machines, clawback policy, ports, PayOS & Fake adapters, repository | Phase 0 | ✅ Complete |
| **Phase 2** | [phase-2-checkout-webhooks-outbox.md](./phase-2-checkout-webhooks-outbox.md) | Checkout (2-phase), webhook settlement, coin fulfillment, outbox, race tests | Phase 1 | ✅ Complete (Unit verified; live PG race/OpenAPI smoke pending PG) |
| **Phase 3** | [phase-3-schedulers-refunds-admin.md](./phase-3-schedulers-refunds-admin.md) | Expiry/orphan/reconciliation/audit crons, full/partial refunds, admin APIs, authz matrix | Phase 2 | ✅ Complete |
| **Phase 4** | [phase-4-frontend-checkout-and-admin.md](./phase-4-frontend-checkout-and-admin.md) | Orval SDK, `/coins` pack store, `/payments/[orderId]`, WS+visibility sync, admin UI, E2E | Phase 2 & 3 | ✅ Complete (Type-check/lint/Vitest verified; Orval sync & live E2E run pending server) |
| **Phase 5** | [phase-5-staging-canary-rollout.md](./phase-5-staging-canary-rollout.md) | Staging live 2,000 VND smoke suite, alerts, canary rollout, public launch | Phase 4 | 🟡 Ready for Live Execution (Alerts, Grafana, smoke script, latency metric & runbook complete) |

---

## Finalized Decision Log

| # | Decision | Selected Option | Rationale |
|---|---|---|---|
| 1 | Payment business model | **Option C — Hybrid-ready** (One-time coin packs in Phase 1; clean seam for recurring Pro subscriptions in Phase 2) | Immediately monetizes existing `coins` economy while decoupling financial orders from fulfillment handlers. |
| 2 | Payment provider | **Option D — `PaymentGatewayPort` with PayOS (VietQR, `VND`) in Phase 1** | Zero gateway fees for Vietnam launch; hexagonal port preserves a clean seam for Stripe/Paddle in Phase 2 (`USD` & auto-renewing subscriptions). |
| 3 | Checkout & payment flow | **Option C — Hybrid Polymorphic Flow** (`qr_inline` primary for PayOS + `checkoutUrl` fallback + `redirect` ready for Phase 2) | Native `DESIGN.md` in-app VietQR UX with instant Socket.IO feedback, mobile banking escape hatch, and non-breaking Phase 2 contract. |
| 4 | Transaction & state machine | **Option B — Guarded State Machine** (Separate Order/Fulfillment & Payment Attempts + optimistic `version` locking) | Isolates money capture from coin fulfillment, handles VietQR late payments & amount mismatches, matches ADR 0020. |
| 5 | Database schema | **Option B — Balanced 5-Table Core** (`payment_products`, `payment_orders`, `payment_attempts`, `payment_refunds`, `payment_webhook_events` + existing `outbox_events`, `idempotency_keys`, `coin_transactions`, `dead_letter_events`) | Supports admin catalog updates & PayOS `BIGINT` `orderCode` without duplicating reliability tables or adding empty Phase 2 billing tables. |
| 6 | Webhook processing | **Option C — Atomic Core Settlement in DB Tx + Async Outbox for Side Effects** | Survives Redis outages cleanly on the money-capture path; reuses `BaseOutboxProcessor` for Socket.IO, emails, and retries. |
| 7 | Security & anti-tampering | **Option C — Risk-Tiered Defense-in-Depth** (Fast HMAC + configurable pull-back threshold + checkout abuse guards + dedicated RBAC) | Sub-30ms settlement for small packs, two-key verification for high-value/anomalous transfers, anti-spam & wallet-cap guards. |
| 8 | Reliability & concurrency | **Option B — Two-Phase DB Reservation + Deterministic Locking + Savepoint Fulfillment + Locked Sweepers** | Zero duplicate PayOS links, no DB tx held across external HTTP, crash recovery for orphaned attempts, zero lost paid orders. |
| 9 | Frontend checkout & UX | **Option C — Push-First Hybrid on Reload-Safe `/payments/[orderId]` Route** | Instant desktop Socket.IO updates, mobile banking app-switch recovery (`visibilitychange` + fallback poll), one route for QR + redirects. |
| 10 | Refunds & reconciliation | **Option B — Full & Partial Admin Refunds (Guarded Non-Negative Clawback) + Automated PayOS Reconciliation Cron** | Self-heals missed PayOS webhooks within minutes while preserving existing `user_wallets.balance >= 0` constraints. |
| 11 | Testing & deployment | **Option B — Layered Test Pyramid (`PAYMENT_GATEWAY_ADAPTER=fake` + Race/Authz Specs + Staging Smoke & Canary Rollout)** | Deterministic zero-cost CI covering real Postgres races + Playwright UI, paired with live 2,000 VND staging/canary smoke checks. |

**PayOS Constraints Factored Into Architecture:**
- **Currency:** `VND` integer minor units only (zero-decimal).
- **Numeric `orderCode`:** PayOS requires positive integer `orderCode` (not UUID) — solved via PostgreSQL sequence `payment_provider_order_code_seq` (`BIGINT`) stored on `payment_attempts.provider_order_code`.
- **Transfer memo:** ≤ 25 characters for cross-bank VietQR compatibility (e.g., `QH <orderCode>`).
- **No API auto-refund:** VietQR transfers are settled via manual bank payout tracked in `payment_refunds` (`manual_bank_transfer`); `provider_api` reserved for Phase 2 Stripe.
- **No auto-debit recurring:** Phase 1 Pro plans (if added before Stripe) operate as fixed-term prepaid passes; true auto-renewing subscriptions arrive via Phase 2 `StripeGatewayAdapter` / `PaddleGatewayAdapter`.

---

## 1. Project-Specific Architecture Overview

The payment system integrates as a new hexagonal bounded context — `PaymentModule` (`quiz_backend/src/modules/payment/`) and `src/features/payments/` (`quiz_frontend`) — reusing QuizHub's existing production primitives:

- **Hexagonal Ports-and-Adapters (`quiz_backend`, ADR 0018):** Pure domain services depend only on `PAYMENT_GATEWAY_PORT`, `PAYMENT_REPOSITORY_PORT`, and `PAYMENT_FULFILLMENT_PORT`.
- **Existing Primitives Reused:**
  - `user_wallets` & `coin_transactions` (`quiz_backend/src/core/database/schema/coins/schema.ts`) via `CoinRepository.applyDeltaInTx` inside shared Drizzle transactions.
  - `outbox_events` (`quiz_backend/src/core/database/schema/outbox/schema.ts`) + `BaseOutboxProcessor` (`aggregate_type = 'payment'`) for WebSocket pushes, Resend receipt emails, and retryable alerts.
  - `idempotency_keys` & `dead_letter_events`.
  - `CoinGateway` (`/coins` Socket.IO namespace + `@socket.io/redis-adapter`) for live `payment:order_updated` and `coin:balance_changed` events.
  - Resend email queue (`BullMQ`, `DEFAULT_BULLMQ_JOB_OPTIONS`) for payment & refund receipts.
  - `cache.acquireAdvisoryLock` on every scheduler (compliant with custom ESLint rules `no-unlocked-scheduler` and `no-raw-redis-keys`).
- **Frontend Contract (`quiz_frontend`):** Swagger/OpenAPI 3.0 → Orval (`pnpm generate:api`) → TanStack Query v5 hooks → `DESIGN.md` & `AGENTS.md` (`PAGE_CONTAINER_CLASS`, `AppBreadcrumbs`, `Outfit` + `JetBrains Mono` `tabular-nums`).

---

## 2. Payment Integration Architecture Diagram

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                         quiz_frontend (Next.js 16)                           │
│  /coins (Pack Store + Resume Banner)   ──►   /payments/[orderId] (QR/Status) │
│  Orval Axios SDK + TanStack Query      ◄──   Socket.IO (/coins) + Visibility │
│  BroadcastChannel (cross-tab sync)           Refetch + Fallback Polling      │
└───────────────────────────────┬───────────────────────────────▲──────────────┘
                                │ HTTPS (JWT + Idempotency-Key) │ Socket.IO
┌───────────────────────────────▼───────────────────────────────┴──────────────┐
│                     quiz_backend (NestJS 12, HPA 3–12 Pods)                  │
│                                                                              │
│  ┌──────────────────────────────┐     ┌────────────────────────────────────┐ │
│  │ PaymentController (JWT)      │     │ PaymentWebhookController (@Public) │ │
│  │ - GET  /payments/products    │     │ - POST /payments/webhooks/:prov    │ │
│  │ - POST /payments/orders      │     │   (rawBody + HMAC + probe handling)│ │
│  │ - GET  /payments/orders/:id  │     └──────────────────┬─────────────────┘ │
│  │ - POST /payments/orders/:id/ │                        │                   │
│  │        cancel                │                        ▼                   │
│  └──────────────┬───────────────┘     ┌────────────────────────────────────┐ │
│                 │                     │ PaymentSettlementService           │ │
│                 ▼                     │ 1. Risk-tiered PayOS pull-back     │ │
│  ┌──────────────────────────────┐     │    (outside DB tx if >= threshold) │ │
│  │ PaymentCheckoutService       │     │ 2. Single Atomic PG Tx:            │ │
│  │ Tx1: Reserve key + order +   │     │    - dedup payment_webhook_events  │ │
│  │      attempt (orderCode seq) │     │    - FOR UPDATE order -> attempt   │ │
│  │ HTTP: PayOS createPaymentLink│     │    - SAVEPOINT -> CoinFulfillment  │ │
│  │ Tx2: Save QR/URL -> pending  │     │    - INSERT outbox_events          │ │
│  └──────────────┬───────────────┘     └──────────────────┬─────────────────┘ │
│                 │                                        │                   │
│  ┌──────────────▼───────────────┐     ┌──────────────────▼─────────────────┐ │
│  │ PaymentGatewayPort           │     │ Async Workers & Locked Crons       │ │
│  │ ├─ PayosGatewayAdapter       │     │ - PaymentOutboxProcessor (WS/Mail) │ │
│  │ ├─ FakePaymentGatewayAdapter │     │ - Expiry & Orphan Sweeper (1 min)  │ │
│  │ └─ [Phase 2] StripeAdapter   │     │ - PayOS Reconciliation (10–15 min) │ │
│  └──────────────┬───────────────┘     │ - Daily Ledger Audit (02:30 UTC)   │ │
│                 │                     └────────┬──────────────────┬────────┘ │
└─────────────────┼──────────────────────────────┼──────────────────┼──────────┘
                  │ HTTPS                        │                  │
        ┌─────────▼──────────┐        ┌──────────▼────────┐  ┌──────▼────────┐
        │   PayOS API / VN   │        │   PostgreSQL 18   │  │    Redis 8    │
        │   Banking Rails    │        │ - payment_* (5)   │  │ - Socket.IO   │
        │   (VietQR)         │        │ - user_wallets    │  │ - Advisory    │
        └─────────┬──────────┘        │ - coin_txns       │  │   Cron Locks  │
                  │ Signed Webhook    │ - outbox_events   │  │ - BullMQ Mail │
                  └──────────────────►│ - idempotency_keys│  │ - Throttler   │
                                      └───────────────────┘  └───────────────┘
```

---

## 3. End-to-End Payment Flow

1. **Catalog Load:** `/coins` fetches active packs via `GET /api/v1/payments/products` and checks for any unexpired `pending` order.
2. **Two-Phase Checkout Creation (`POST /api/v1/payments/orders` + `Idempotency-Key`):**
   - Validates `PAYMENTS_ENABLED`, throttle, active pending cap (≤ 3), active product, and `wallet.balance + grantCoins <= 1_000_000`.
   - **Tx 1 (~5ms):** Reserves `(user_id, idempotency_key)` + inserts `payment_orders (pending)` with frozen `product_snapshot` + `payment_attempts (initiated)` with `nextval('payment_provider_order_code_seq')`.
   - **External HTTP (no DB lock):** Calls `PayosGatewayAdapter.createCheckout()` (5s timeout, 15m TTL, transfer memo `QH <orderCode>`).
   - **Tx 2 (~5ms):** Saves `checkout_url`, `qr_payload`, `provider_payment_id`, flips attempt → `pending`, caches response in `idempotency_keys`.
3. **In-App VietQR Checkout:** Browser navigates to `/payments/[orderId]`, renders high-contrast QR (white quiet zone in both light/dark mode), bank copy buttons, `JetBrains Mono` countdown, and *"Open PayOS / Banking App"* fallback (`checkoutUrl`).
4. **Webhook Settlement (`POST /api/v1/payments/webhooks/payos`):**
   - Verifies PayOS HMAC-SHA256 (`crypto.timingSafeEqual`). Handles `orderCode === 123` registration probe with `200 OK`.
   - For high-value (`>= PAYMENT_VERIFY_PULLBACK_THRESHOLD_VND`) or late/anomalous webhooks, executes bounded-timeout (2s) `GET /v2/payment-requests/{orderCode}` **outside** the DB tx.
   - **Single Atomic PG Tx:** Dedup `payment_webhook_events` → lock `payment_orders` → `payment_attempts` (`FOR UPDATE`) → verify exact `amount_minor` & `currency` → transition attempt (`succeeded`) & order (`paid`) → `SAVEPOINT coin_fulfillment` → `CoinRepository.applyDeltaInTx` (`COIN_PACK_PURCHASE`, `idempotency_key = 'payment:fulfill:' + orderId`) → flip order to `fulfilled` (or rollback to savepoint → `fulfillment_failed`) → insert `outbox_events (aggregate_type = 'payment')` → commit → return `200 OK { "success": true }`.
5. **Async Side Effects & UI Sync:** `PaymentOutboxProcessor` wakes via `LISTEN/NOTIFY`, emits `payment:order_updated` + `coin:balance_changed` via `CoinGateway`, creates an in-app notification, and enqueues Resend email receipt. Frontend updates instantly via Socket.IO, backed by `visibilitychange` refetch (mobile banking app switch) and 10s fallback polling.

---

## 4. Database Schema & Entity Relationships

### PostgreSQL Enums (`quiz_backend/src/core/database/schema/shared/enums.ts`)
- Extend `coinReason`: `'COIN_PACK_PURCHASE'`, `'COIN_PACK_REFUND'`.
- Extend `notificationType`: `'payment_succeeded'`, `'payment_refunded'`, `'payment_action_required'`.
- New enums: `payment_provider` (`'payos' | 'stripe' | 'paddle' | 'fake'`), `payment_product_type` (`'coin_pack' | 'subscription_pass'`), `payment_checkout_mode` (`'qr_inline' | 'redirect'`), `payment_order_status`, `payment_attempt_status`, `payment_refund_method`, `payment_refund_status`, `payment_webhook_status`.

### 5 Core Tables (`quiz_backend/src/core/database/schema/payment/schema.ts`)

1. **`payment_products`**: `product_id` (UUIDv7 PK), `sku` (UNIQUE), `product_type`, `name`, `description`, `currency` (`CHAR(3)`), `amount_minor` (`BIGINT > 0`), `grant_config` (`JSONB`), `is_active`, `sort_order`, timestamps.
2. **`payment_orders`**: `order_id` (UUIDv7 PK), `user_id` (`FK RESTRICT`), `product_id` (`FK RESTRICT`), `order_type`, `status`, `currency`, `amount_minor` (`BIGINT > 0`), `refunded_amount_minor` (`0 <= x <= amount_minor`), `product_snapshot` (`JSONB`), `idempotency_key`, `fulfillment_ref`, `failure_reason`, `version`, lifecycle timestamps.
   - `UNIQUE (user_id, idempotency_key)`
   - `INDEX (user_id, created_at DESC, order_id DESC)`
   - `INDEX (status, created_at)`
3. **`payment_attempts`** (+ sequence `payment_provider_order_code_seq START 100001`): `attempt_id` (UUIDv7 PK), `order_id` (`FK RESTRICT`), `provider`, `provider_order_code` (`BIGINT`), `provider_payment_id`, `checkout_mode`, `checkout_url`, `qr_payload` (`JSONB`), `status`, `amount_minor`, `paid_amount_minor`, `currency`, `expires_at`, `provider_raw_response` (`JSONB`), `version`, timestamps.
   - `UNIQUE (provider, provider_order_code) WHERE provider_order_code IS NOT NULL`
   - `UNIQUE (provider, provider_payment_id) WHERE provider_payment_id IS NOT NULL`
   - `UNIQUE (order_id) WHERE status IN ('initiated', 'pending')`
   - `UNIQUE (order_id) WHERE status IN ('succeeded', 'late_succeeded')`
   - `INDEX (status, expires_at) WHERE status IN ('initiated', 'pending')`
4. **`payment_refunds`**: `refund_id` (UUIDv7 PK), `order_id` (`FK RESTRICT`), `attempt_id` (`FK RESTRICT`), `amount_minor` (`BIGINT > 0`), `currency`, `refund_method`, `status`, `reason`, `external_reference`, `coin_clawback_tx_id` (`FK RESTRICT`), `clawback_coins` (`>= 0`), `unrecovered_coins` (`>= 0`), `initiated_by_user_id` (`FK RESTRICT`), `completed_by_user_id` (`FK RESTRICT`), `metadata` (`JSONB`), timestamps.
5. **`payment_webhook_events`**: `webhook_event_id` (UUIDv7 PK), `provider`, `provider_event_id`, `event_type`, `attempt_id` (`FK SET NULL`), `signature_valid`, `processing_status`, `payload` (`JSONB`), `error_message`, `correlation_id`, `received_at`, `processed_at`.
   - `UNIQUE (provider, provider_event_id)`
   - `INDEX (processing_status, received_at)`

```text
users (1) ──────────< payment_orders (N) >──────── (1) payment_products
                          │      │
                          │      └────────< payment_refunds (N) ──> coin_transactions
                          │
                          └───────────────< payment_attempts (N)
                                                    │
                                                    └────< payment_webhook_events (N)

payment_orders.order_id  ──(reference_id, idempotency_key)──► coin_transactions ──► user_wallets
payment_orders           ──(same PG Tx)─────────────────────► outbox_events (aggregate_type='payment')
```

---

## 5. Backend Module Structure

```text
quiz_backend/src/modules/payment/
├── payment.module.ts
├── payment.constants.ts
├── application/
│   ├── payment-checkout.service.ts
│   ├── payment-settlement.service.ts
│   ├── payment-refund.service.ts
│   ├── payment-reconciliation.service.ts
│   └── payment-catalog.service.ts
├── domain/
│   ├── state-machine/{order-state-machine.ts, attempt-state-machine.ts}
│   ├── errors/payment-domain.errors.ts
│   ├── ports/{payment-gateway.port.ts, payment-repository.port.ts, payment-fulfillment.port.ts}
│   ├── services/{payment-metrics.service.ts, refund-clawback.policy.ts}
│   └── types/payment.types.ts
├── dto/
│   ├── request/{create-payment-order.dto.ts, list-payment-orders-query.dto.ts, admin-create-refund.dto.ts, admin-complete-refund.dto.ts, admin-upsert-product.dto.ts}
│   └── response/{payment-product.dto.ts, payment-order.dto.ts, payment-order-detail.dto.ts, payment-refund.dto.ts}
├── infrastructure/
│   ├── gateways/{payos-gateway.adapter.ts, payos-signature.util.ts, fake-payment-gateway.adapter.ts}
│   ├── fulfillment/{payment-fulfillment.registry.ts, coin-pack-fulfillment.adapter.ts}
│   ├── repositories/payment.repository.ts
│   ├── outbox/payment-outbox-processor.service.ts
│   └── schedulers/{payment-expiry.scheduler.ts, payment-reconciliation.scheduler.ts, payment-audit.scheduler.ts}
└── transport/
    ├── controllers/{payment.controller.ts, payment-webhook.controller.ts, payment-admin.controller.ts, payment-dev.controller.ts}
    └── presenters/payment.presenter.ts
```

---

## 6. API Endpoint Specifications

| Method & Path | Auth / RBAC | Purpose |
|---|---|---|
| `GET /api/v1/payments/products` | JWT | List active products (`?currency=VND&type=coin_pack`) |
| `POST /api/v1/payments/orders` | JWT + `@Throttle(10/min)` | Create checkout order (`Idempotency-Key` header required; body `{ productSku, provider? }`) |
| `GET /api/v1/payments/orders` | JWT | User's cursor-paginated purchase history |
| `GET /api/v1/payments/orders/:orderId` | JWT + Owner | Order detail + active QR/checkout instruction (`404` if non-owner) |
| `POST /api/v1/payments/orders/:orderId/cancel` | JWT + Owner | Cancel pending order + cancel PayOS link |
| `POST /api/v1/payments/webhooks/:provider` | `@Public()` + HMAC + high throttle | Receive signed provider webhooks (`200 OK { "success": true }`) |
| `GET /api/v1/admin/payments/orders` | `PAYMENT_READ` | Filterable ops queue (`requires_review`, `fulfillment_failed`, etc.) |
| `POST /api/v1/admin/payments/orders/:orderId/reconcile` | `PAYMENT_READ` | Instant PayOS status sync & auto-heal |
| `POST /api/v1/admin/payments/orders/:orderId/retry-fulfillment` | `PAYMENT_REFUND` | Retry coin grant on `fulfillment_failed` orders |
| `POST /api/v1/admin/payments/orders/:orderId/refunds` | `PAYMENT_REFUND` | Initiate full/partial refund + guarded coin clawback (self-refund refused per ADR 0033) |
| `POST /api/v1/admin/payments/refunds/:refundId/complete` | `PAYMENT_REFUND` | Record manual bank transfer ref & finalize refund |
| `POST/PATCH /api/v1/admin/payments/products[/:id]` | `PAYMENT_CATALOG_MANAGE` | Manage product catalog |
| `POST /api/v1/payments/dev/simulate-webhook` | Dev/Test ONLY | Unmounted in production; emits real HMAC-signed webhook into controller |

---

## 7. Payment State Machine & Transition Rules

### `payment_attempts`
- `initiated` → `pending` | `failed` | `expired`
- `pending` → `succeeded` | `amount_mismatch` | `cancelled` | `expired` | `failed`
- `expired` / `cancelled` → `late_succeeded` | `amount_mismatch` *(never drops late bank funds)*
- Terminal: `succeeded`, `late_succeeded`, `failed`, `amount_mismatch`

### `payment_orders`
- `pending` → `paid` | `cancelled` | `expired` | `failed` | `requires_review`
- `expired` / `cancelled` → `requires_review` *(on `late_succeeded`)*
- `paid` → `fulfilled` | `fulfillment_failed`
- `fulfillment_failed` → `fulfilled` | `refunded`
- `requires_review` → `fulfilled` | `partially_refunded` | `refunded`
- `fulfilled` → `partially_refunded` | `refunded`
- `partially_refunded` → `partially_refunded` | `refunded`
- Terminal: `refunded`, `failed`

### `payment_refunds`
- `requested` → `processing` (coins clawed back atomically) → `completed` | `failed` | `cancelled`

All transitions enforce `WHERE id = $1 AND status = $expected AND version = $v` (optimistic locking, ADR 0020).

---

## 8. Security, Reliability, Monitoring & Phase 2 Extension

- **Security:** Server-only pricing, constant-time HMAC-SHA256, configurable pull-back threshold (`PAYMENT_VERIFY_PULLBACK_THRESHOLD_VND`), strict `order.userId === jwt.sub`, ADR-0033-aligned split RBAC (`PAYMENT_READ`, `PAYMENT_REFUND`, `PAYMENT_CATALOG_MANAGE`) + self-refund refusal + audit logs, Pino secret redaction, `PAYMENT_GATEWAY_ADAPTER=fake` boot refusal in production.
- **Reliability:** Two-phase checkout (no DB lock across HTTP), deterministic lock order (`orders` → `attempts` → `user_wallets`), `SAVEPOINT` around coin fulfillment, `BaseOutboxProcessor` for async side effects, Redis advisory locks on all crons (`no-unlocked-scheduler`).
- **Observability & Runbooks:** Prometheus metrics (`payment_fulfillment_failed_total`, `payment_requires_review_total`, `payment_webhook_invalid_sig_total`, `payment_reconciliation_recovered_total`, `payment_outbox_dlq_count`, `payment_gateway_latency_ms`), Sentry tags, `PAYMENTS_ENABLED=false` kill-switch (blocks new checkouts while keeping webhooks & reconciliation live).
- **Phase 2 Extension Seam (Stripe / Paddle):** Add `payment_customers` + `subscriptions` tables, implement `StripeGatewayAdapter` (`checkoutMode: 'redirect'`, raw-body HMAC already wired in `main.ts`), register `SubscriptionFulfillmentAdapter`. Zero breaking changes to Phase 1 tables, API contracts, or `/payments/[orderId]`.
