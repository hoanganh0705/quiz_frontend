# Phase 3: Locked Schedulers, Reconciliation, Refunds, Admin APIs & Metrics

> **Parent:** [MASTER_PLAN.md](./MASTER_PLAN.md)  
> **Previous:** [phase-2-checkout-webhooks-outbox.md](./phase-2-checkout-webhooks-outbox.md)  
> **Next:** [phase-4-frontend-checkout-and-admin.md](./phase-4-frontend-checkout-and-admin.md)  
> **Status:** ✅ Complete  
> **Dependencies:** Phase 2

---

## Objective

Add automated operational safety nets (expiry/orphan sweeper, PayOS missed-webhook reconciliation, daily ledger parity audit), full & partial admin refunds with guarded non-negative coin clawback, admin management APIs, Prometheus metrics, and full authorization matrix E2E coverage.

---

## Tasks

### 1. Locked Background Schedulers (`modules/payment/infrastructure/schedulers/`)
*(Every `@Cron` wraps execution in `acquireSchedulerLockOrRecordSkip` to pass custom ESLint rules `no-unlocked-scheduler` and `no-raw-redis-keys`.)*
- [x] Implement `PaymentExpiryScheduler` (`*/1 * * * *`, lock `payment:cron:expiry`) delegating to `PaymentReconciliationService.expireOverdueAndRecoverOrphans()`.
- [x] Implement `PaymentReconciliationScheduler` (`*/10 * * * *`, lock `payment:cron:reconcile`) delegating to `PaymentReconciliationService.reconcilePendingBatch()`.
- [x] Implement `PaymentAuditScheduler` (`30 2 * * *` daily UTC, lock `payment:cron:audit`) delegating to `PaymentReconciliationService.runDailyIntegrityAudit()`.

### 2. Refund & Admin Application Services (`modules/payment/application/`)
- [x] Implement `PaymentRefundService`:
  - **Self-refund refusal (ADR 0033):** Refuses when `adminUserId === order.userId`, increments `refused_self` metric, and writes an audit event.
  - **Initiate refund (`initiateRefund`):** Locks `payment_orders` (`FOR UPDATE`), checks refundable total, computes proportional clawback via `computeRefundClawback` (`balance >= 0` or audited `allowPartialClawback` override), executes `clawbackInTx`, links `coin_clawback_tx_id`, writes audit log.
  - **Complete refund (`completeRefund`):** Locks refund & order, records `externalReference`, flips refund → `completed`, updates `refunded_amount_minor` & `order.status` (`partially_refunded` / `refunded`), enqueues `payment.refund_completed` outbox event, writes audit log.
  - **Retry fulfillment (`retryFulfillment`):** Retries coin grant inside a `SAVEPOINT` for `fulfillment_failed` / `requires_review` orders.
- [x] Implement `PaymentReconciliationService` (shared by crons and on-demand admin sync).

### 3. Admin Controller & Observability
- [x] Implement `PaymentAdminController` (`@Permissions(Permission.PAYMENT_READ | PAYMENT_REFUND | PAYMENT_CATALOG_MANAGE)`):
  - `GET /api/v1/admin/payments/orders`
  - `POST /api/v1/admin/payments/orders/:orderId/reconcile`
  - `POST /api/v1/admin/payments/orders/:orderId/retry-fulfillment`
  - `POST /api/v1/admin/payments/orders/:orderId/refunds`
  - `POST /api/v1/admin/payments/refunds/:refundId/complete`
  - `POST /api/v1/admin/payments/products` & `PATCH /api/v1/admin/payments/products/:productId`
- [x] Implement `PaymentMetricsService` & register Prometheus counters/gauges in `src/core/observability/metrics.registry.ts` (`quiz_payment_orders_created_total`, `quiz_payment_webhooks_received_total`, `quiz_payment_webhook_invalid_sig_total`, `quiz_payment_fulfillment_failed_total`, `quiz_payment_requires_review_total`, `quiz_payment_reconciliation_recovered_total`, `quiz_payment_refunds_total`, `quiz_payment_audit_drift_total`).

### 4. Tests & Authz Matrix
- [x] Unit tests: `payment-refund.service.spec.ts` and `payment-reconciliation.service.spec.ts`.
- [x] Added payment & admin payment routes to `test/fixtures/authz-matrix.ts` (full `test/authz.e2e-spec.ts` run ready once local PG/Redis is up).

---

## Files / Modules Likely Affected

- `quiz_backend/src/modules/payment/infrastructure/schedulers/**` *(new)*
- `quiz_backend/src/modules/payment/application/{payment-refund,payment-reconciliation}.service.ts` *(new)*
- `quiz_backend/src/modules/payment/domain/services/payment-metrics.service.ts` *(new)*
- `quiz_backend/src/modules/payment/transport/controllers/payment-admin.controller.ts` *(new)*
- `quiz_backend/src/core/observability/metrics.registry.ts`
- `quiz_backend/test/fixtures/authz-matrix.ts`

---

## Expected Outcome

Production-grade self-healing reconciliation, audited full/partial refunds with intact `balance >= 0` invariants, complete Prometheus telemetry, and verified RBAC boundaries.

---

## Acceptance Criteria

- [x] `npx eslint src/modules/payment/` passes with zero `no-unlocked-scheduler` or `no-raw-redis-keys` violations.
- [x] Payment & admin payment routes registered in `test/fixtures/authz-matrix.ts` (full `test/authz.e2e-spec.ts` pending live PG/Redis).
- [x] Reconciliation service auto-heals a missed webhook into `fulfilled` and records `paymentReconciliationRecovered` (verified in `payment-reconciliation.service.spec.ts`).
- [x] Over-refunds, insufficient-balance clawbacks without override, and admin self-refunds are rejected with RFC 7807 errors and audited (verified in `payment-refund.service.spec.ts`).
- [x] `MetricsRegistry` registers all 8 `quiz_payment_*` Prometheus metrics for `/api/v1/metrics`.

---

## Potential Risks

- **PayOS API rate limits during reconciliation bursts:** If PayOS experiences a widespread webhook delay and hundreds of attempts are unresolved simultaneously, uncapped polling could throttle our API key. Enforce strict batch limit (50/run) and sequential/low-concurrency (2–3) pacing inside `PaymentReconciliationScheduler`.
