# Phase 2: Checkout, Webhook Settlement, Coin Fulfillment & Outbox

> **Parent:** [MASTER_PLAN.md](./MASTER_PLAN.md)  
> **Previous:** [phase-1-domain-and-gateways.md](./phase-1-domain-and-gateways.md)  
> **Next:** [phase-3-schedulers-refunds-admin.md](./phase-3-schedulers-refunds-admin.md)  
> **Status:** ✅ Complete (Unit tests verified; live Postgres race/OpenAPI smoke pending local PG)  
> **Dependencies:** Phase 1

---

## Objective

Wire the complete end-to-end backend payment flow: two-phase checkout creation, user order queries/cancellation, public HMAC-verified webhook ingestion with risk-tiered pull-back verification, atomic settlement + savepoint coin fulfillment, `PaymentOutboxProcessor` (Socket.IO `/coins` + in-app notification + Resend receipt email), and real-Postgres concurrency/race tests.

---

## Tasks

### 1. Fulfillment Adapter & Registry (`modules/payment/infrastructure/fulfillment/`)
- [x] Implement `CoinPackFulfillmentAdapter`:
  - `validatePreCheckout`: reads `user_wallets.balance` and rejects with `PaymentWalletCapExceededError` (`409`) if `balance + coinAmount + bonusCoins > 1_000_000`.
  - `fulfillInTx(tx, order)`: locks wallet row, checks cap (never silently clamps), calls `CoinRepository.applyDeltaInTx` inside the settlement transaction's `SAVEPOINT` with `reason = 'COIN_PACK_PURCHASE'`, `referenceType = 'payment_order'`, `referenceId = order.orderId`, `idempotencyKey = 'payment:fulfill:' + order.orderId`.
  - `clawbackInTx(tx, refund, order)`: deducts `refund.clawbackCoins` with `reason = 'COIN_PACK_REFUND'`, `idempotencyKey = 'payment:refund:' + refund.refundId`.
- [x] Implement `PaymentFulfillmentRegistry` dispatching by `order.orderType` (Phase 1: `'coin_pack'`; Phase 2 seam: `'subscription_pass'`).

### 2. Application Services (`modules/payment/application/`)
- [x] Implement `PaymentCatalogService` (active product listing by currency/type + admin upsert/update).
- [x] Implement `PaymentCheckoutService`:
  - Validates `PAYMENTS_ENABLED`, `Idempotency-Key` format, active pending-order cap (≤ 3), and `fulfillment.validatePreCheckout`.
  - Executes **Tx 1 (Reserve)** → **PayOS HTTP `createCheckout` (no DB lock)** → **Tx 2 (Finalize)**; handles concurrent same-key requests cleanly (`200` idempotent replay if already `pending`, `409` if still `initiated`).
  - Implements `getUserOrder`, `listUserOrders` (cursor pagination), and `cancelUserOrder` (best-effort PayOS cancel outside Tx + locked DB transition).
- [x] Implement `PaymentSettlementService`:
  - Verifies signature via `PaymentGatewayPort.verifyAndParseWebhook`; audits invalid signatures (`401`).
  - Handles PayOS probe `orderCode === 123` → `200 OK { success: true }`.
  - Executes **risk-tiered pull-back verification** (`GET /v2/payment-requests/{orderCode}`, 2s timeout) **outside** any DB transaction when `amountMinor >= PAYMENT_VERIFY_PULLBACK_THRESHOLD_VND` or attempt is already `expired`/`cancelled`, deferring timeouts via `outbox_events (payment.verify_and_settle)`.
  - Executes **Single Atomic Settlement Tx**: dedup `payment_webhook_events` → `FOR UPDATE` (`payment_orders` → `payment_attempts`) → exact `amount_minor` & `currency` check → guarded state transition → `SAVEPOINT coin_fulfillment` → `fulfillInTx` → on savepoint error sets `fulfillment_failed` without rolling back `paid` → inserts `outbox_events (aggregate_type = 'payment')`.

### 3. Outbox Processor & Real-Time / Email Side Effects
- [x] Implement `PaymentOutboxProcessorService` extending `BaseOutboxProcessor` (`aggregateType = 'payment'`, `maxRetries = 8`, `baseDelaySeconds = 30`, both crons Redis-advisory-locked):
  - Dispatches `payment.order_settled` (Socket.IO `payment:order_updated` + `coin:balance_changed`, in-app `payment_succeeded`, BullMQ Resend receipt email), `payment.verify_and_settle`, `payment.fulfillment_failed`, `payment.requires_review`, and `payment.refund_completed`.
- [x] Add `pushPaymentOrderUpdated` to `src/modules/coins/transport/gateway/coin.gateway.ts` and export `CoinGateway` from `CoinModule`.
- [x] Add HTML/text payment receipt & refund email template (`payment-receipt.template.ts`) and BullMQ handler (`payment-receipt.handler.ts`) in `src/modules/email/`.

### 4. Controllers, DTOs & Module Wiring (`modules/payment/transport/`)
- [x] Create request/response Swagger DTOs (`payment-request.dto.ts`, `payment-response.dto.ts`) and `PaymentPresenter`.
- [x] Implement `PaymentController` (`GET /payments/products`, `POST /payments/orders`, `GET /payments/orders`, `GET /payments/orders/:orderId`, `POST /payments/orders/:orderId/cancel`) with `@Throttle(10/min)` on order creation.
- [x] Implement `PaymentWebhookController` (`POST /payments/webhooks/:provider`) with `@Public()`, `@SkipResponseEnvelope()`, high-limit `@Throttle(600/min)`, and direct `@Req()` body parsing so additive provider fields bypass `forbidNonWhitelisted`.
- [x] Implement `PaymentDevController` (`POST /payments/dev/simulate-webhook`) conditionally mounted **only** when `NODE_ENV !== 'production'`.
- [x] Wire `PaymentModule` in `src/app.module.ts`.

### 5. Unit, Concurrency & Contract Tests
- [x] Unit test suites: `payment-checkout.service.spec.ts`, `payment-settlement.service.spec.ts`, `payment-receipt.template.spec.ts`.
- [ ] Run live-Postgres `payment.race.spec.ts` and `pnpm generate:openapi` / `pnpm smoke:openapi` once local Postgres & backend server are started.

---

## Files / Modules Likely Affected

- `quiz_backend/src/modules/payment/application/{payment-catalog,payment-checkout,payment-settlement}.service.ts` *(new)*
- `quiz_backend/src/modules/payment/infrastructure/fulfillment/**` *(new)*
- `quiz_backend/src/modules/payment/infrastructure/outbox/payment-outbox-processor.service.ts` *(new)*
- `quiz_backend/src/modules/payment/transport/**` *(new)*
- `quiz_backend/src/modules/payment/dto/**` *(new)*
- `quiz_backend/src/modules/payment/payment.module.ts` *(new)*
- `quiz_backend/src/modules/coins/transport/gateway/coin.gateway.ts`
- `quiz_backend/src/modules/email/**`
- `quiz_backend/src/app.module.ts`

---

## Expected Outcome

Complete backend checkout-to-fulfillment pipeline working end-to-end locally with `PAYMENT_GATEWAY_ADAPTER=fake`, passing real-Postgres concurrency tests and emitting live WebSocket + email notifications.

---

## Acceptance Criteria

- [x] Checkout → webhook → savepoint coin fulfillment → outbox WS/notification/email pipeline wired and unit-tested (`payment-checkout.service.spec.ts`, `payment-settlement.service.spec.ts`, `payment-receipt.template.spec.ts`).
- [x] PayOS probe (`orderCode: 123`) with valid signature handled cleanly (`{ outcome: 'probe' }`).
- [x] Invalid webhook signature records audit row (`signature_valid = false`) and throws `PaymentSignatureInvalidError` (`401`).
- [x] `PaymentDevController` is excluded from `PaymentModule` controllers when `NODE_ENV === 'production'`.
- [ ] Live-Postgres concurrency/OpenAPI verification pending local Postgres startup.

---

## Potential Risks

- **`CoinRepository.applyDeltaInTx` clamping behavior:** Verify that `CoinPackFulfillmentAdapter` checks the `1,000,000` cap *inside* the `SAVEPOINT` (throwing an explicit error instead of silently clamping via `LEAST(1000000, ...)`!) so a paid user can never have purchased coins silently truncated.
- **Global `ValidationPipe` rejecting webhooks:** Verify via E2E Supertest that sending unknown extra fields in a signed PayOS webhook payload succeeds (`200 OK`) rather than failing with `400`.
