# Phase 1: Pure Domain Layer, Ports, Gateway Adapters & Repository

> **Parent:** [MASTER_PLAN.md](./MASTER_PLAN.md)  
> **Previous:** [phase-0-foundations-schema-config.md](./phase-0-foundations-schema-config.md)  
> **Next:** [phase-2-checkout-webhooks-outbox.md](./phase-2-checkout-webhooks-outbox.md)  
> **Status:** ✅ Complete  
> **Dependencies:** Phase 0

---

## Objective

Implement the pure payment domain layer (explicit state machines, clawback policy, typed domain errors, port interfaces), the PayOS VietQR gateway adapter + cryptographic signature verifier, the `FakePaymentGatewayAdapter` for CI/dev, and the Drizzle `PaymentRepository` — fully unit-tested before wiring HTTP controllers.

---

## Tasks

### 1. Domain State Machines & Policies (`modules/payment/domain/`)
- [x] Create `payment.constants.ts` (checkout TTL defaults, pending order cap, Redis advisory lock keys following `no-raw-redis-keys` conventions, PayOS probe `orderCode = 123`, transfer memo prefix `QH`).
- [x] Create `domain/types/payment.types.ts` (canonical provider-agnostic types: `CheckoutInstruction`, `NormalizedWebhookEvent`, `ProviderPaymentStatus`, `ProductSnapshot`).
- [x] Create `domain/errors/payment-domain.errors.ts` extending `BaseDomainException`.
- [x] Implement `domain/state-machine/order-state-machine.ts` with explicit transition table & `assertOrderTransition(from, to)`.
- [x] Implement `domain/state-machine/attempt-state-machine.ts` with explicit transition table & `assertAttemptTransition(from, to)` including `expired`/`cancelled` → `late_succeeded` and `amount_mismatch` (plus `refund-state-machine.ts`).
- [x] Implement `domain/services/refund-clawback.policy.ts` (cumulative proportional coin clawback math, remaining refundable amount check, non-negative `balance >= 0` enforcement, and `allowPartialClawback` deficit computation).

### 2. Hexagonal Port Interfaces (`modules/payment/domain/ports/`)
- [x] Define `PAYMENT_GATEWAY_PORT` (`createCheckout`, `cancelCheckout`, `getPaymentStatus`, `verifyAndParseWebhook`).
- [x] Define `PAYMENT_REPOSITORY_PORT` (product lookups, two-phase checkout reserve/finalize, deterministic `FOR UPDATE` settlement locks, webhook dedup insert, refund persistence, cursor-paginated queries, reconciliation candidate queries).
- [x] Define `PAYMENT_FULFILLMENT_PORT` (`supports`, `validatePreCheckout`, `fulfillInTx`, `clawbackInTx`).

### 3. Gateway Adapters (`modules/payment/infrastructure/gateways/`)
- [x] Implement `payos-signature.util.ts` (canonical alphabetical key sorting, null/undefined normalization, `signPayosCreateRequest`, `signPayosData`, constant-time `verifyPayosWebhookSignature` via `crypto.timingSafeEqual`).
- [x] Implement `payos-gateway.adapter.ts` (`POST /v2/payment-requests`, `cancel`, `GET /v2/payment-requests/{orderCode}`, 25-char description limit, timeout/error mapping, webhook normalization + probe detection).
- [x] Implement `fake-payment-gateway.adapter.ts` (deterministic VietQR payload, in-memory status simulation, shared PayOS HMAC verification).

### 4. Drizzle Repository (`modules/payment/infrastructure/repositories/`)
- [x] Implement `payment.repository.ts` & `payment-row.mappers.ts` (`nextval('payment_provider_order_code_seq')`, two-phase reserve with `pg_advisory_xact_lock` + finalize, canonical lock order `orders` → `attempts`, optimistic `version` guards, `runInSavepoint`, cursor pagination, reconciliation/audit queries).

### 5. Unit Tests
- [x] `order-state-machine.spec.ts` & `attempt-state-machine.spec.ts` (100% legal & illegal transition coverage).
- [x] `payos-signature.util.spec.ts` (canonical sorting, null handling, valid/tampered/malformed signatures).
- [x] `payos-gateway.adapter.spec.ts` (PayOS create/status/error/webhook/probe contract + `FakePaymentGatewayAdapter`).
- [x] `refund-clawback.policy.spec.ts` (full, multi-partial zero-drift rounding, over-refund, insufficient balance, admin override deficit).

---

## Files / Modules Likely Affected

- `quiz_backend/src/modules/payment/payment.constants.ts` *(new)*
- `quiz_backend/src/modules/payment/domain/**` *(new)*
- `quiz_backend/src/modules/payment/infrastructure/gateways/**` *(new)*
- `quiz_backend/src/modules/payment/infrastructure/repositories/payment.repository.ts` *(new)*

---

## Expected Outcome

A rock-solid, framework-independent payment domain and tested PayOS + Fake gateway adapters ready for application orchestration in Phase 2.

---

## Acceptance Criteria

- [x] All domain and gateway unit tests pass (`pnpm test -- src/modules/payment`: 5 suites, 21 tests).
- [x] Zero direct imports of `pg`, `drizzle-orm`, or `@payos/node` inside `modules/payment/domain/**` (hexagonal boundary intact per ADR 0018).
- [x] `payos-signature.util.ts` passes PayOS canonical serialization & HMAC verification tests and rejects tampered/malformed payloads.

---

## Potential Risks

- **PayOS payload field quirks:** PayOS can return `null` or empty strings for optional fields (`counterAccountBankId`, `virtualAccountName`) inside `data`. Ensure the canonical serializer handles `null`/`undefined` identically to PayOS's specification (verify against official PayOS SDK/docs before finalizing).
