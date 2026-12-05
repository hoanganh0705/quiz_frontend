# Phase 5: Staging Live PayOS Smoke Suite, Monitoring & Production Canary Rollout

> **Parent:** [MASTER_PLAN.md](./MASTER_PLAN.md)  
> **Previous:** [phase-4-frontend-checkout-and-admin.md](./phase-4-frontend-checkout-and-admin.md)  
> **Status:** 🟡 Engineering Artifacts Complete — Ready for Live PayOS Staging & Production Execution *(Prometheus alerts, Grafana dashboard, gateway latency histogram, kill-switch & redaction tests, `pnpm smoke:payments` script, and operations runbook are implemented and verified; live 2,000 VND bank transfers require staging/production PayOS credentials)*  
> **Dependencies:** Phase 4

---

## Objective

Verify real Vietnam bank transfers end-to-end against PayOS in staging, wire production Prometheus alerts & Sentry tracking, execute a controlled 2,000 VND production canary purchase, and enable payments publicly with a verified rollback/kill-switch procedure.

---

## Tasks

### 1. Staging PayOS Environment & Webhook Wiring
- [ ] Provision staging PayOS channel (`PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`) and configure `PAYMENT_GATEWAY_ADAPTER=payos`, `PAYMENTS_ENABLED=true`.
- [ ] Verify reverse proxy / load balancer settings: `TRUST_PROXY=true`, HTTPS termination intact, WAF/rate-limiter allows PayOS webhook egress to `POST /api/v1/payments/webhooks/payos`, raw body untouched.
- [ ] Register staging webhook URL in PayOS dashboard and verify the `orderCode: 123` registration probe succeeds (`200 OK`) and logs `payment_webhook_probe_accepted`.

### 2. Staging Live Smoke Test Suite (Real 2,000 VND Transfers)
- [ ] **Scenario 1 — Happy Path (Desktop QR):** Create 2,000 VND order on `/coins` → scan QR from Vietnamese banking app → verify `/payments/[orderId]` flips to `Fulfilled` via Socket.IO within seconds, `user_wallets` + `coin_transactions` match 1:1, and Resend receipt email arrives.
- [ ] **Scenario 2 — Mobile App-Switch Recovery:** Open `/payments/[orderId]` on mobile phone → switch to banking app (background browser) → pay 2,000 VND → switch back to browser → verify `visibilitychange` immediately displays `Fulfilled`.
- [ ] **Scenario 3 — Cancel Flow:** Create order → click Cancel → verify DB status `cancelled` and link cancelled in PayOS dashboard.
- [ ] **Scenario 4 — Expiry Flow:** Create order with short staging TTL → allow to expire → verify `PaymentExpiryScheduler` flips attempt & order to `expired` cleanly.
- [ ] **Scenario 5 — Missed Webhook Auto-Healing:** Temporarily block/misroute webhook URL → pay 2,000 VND → wait for `PaymentReconciliationScheduler` (or run admin Sync) → verify order heals to `fulfilled` with exactly 1 coin credit and `payment_reconciliation_recovered_total` increments.
- [ ] **Scenario 6 — Admin Manual Refund & Clawback:** Trigger partial or full refund in Admin Panel → verify coins clawed back atomically (`COIN_PACK_REFUND`, `balance >= 0`) → enter manual bank payout ref → verify refund transitions to `completed` and refund receipt email sends.

### 3. Production Observability & Alerts
- [x] Configure Prometheus/Grafana dashboard and alert rules (`quiz_backend/docs/observability/payment-alerts.prometheus.yml` & `quiz_backend/docs/observability/payment-dashboard.grafana.json`), plus wire `quiz_payment_gateway_latency_seconds` histogram into `PayosGatewayAdapter` & `MetricsRegistry`:
  - **P1 Immediate:** `quiz_payment_fulfillment_failed_total >= 1`, `quiz_payment_requires_review_total >= 1`, `quiz_outbox_dlq_total{aggregate_type="payment"} >= 1`, `quiz_payment_audit_drift_total > 0`.
  - **P2 Warning:** `quiz_payment_webhook_invalid_sig_total > 5` in 5m, `quiz_payment_reconciliation_recovered_total > 2` in 30m, `quiz_payment_gateway_latency_seconds` p95 `> 3s`, `quiz_scheduler_skipped_total{job=~"payment-.*"} >= 3` in 15m.
- [x] Verify secret redaction (`pino.config.spec.ts` covers `x-api-key`, `x-client-id`, `stripe-signature`, `apiKey`, `checksumKey`, `signature`) and document Sentry/outbox verification in `quiz_backend/docs/runbooks/payment-operations-and-rollout.md`.
- [x] Build automated staging/canary smoke script (`quiz_backend/scripts/smoke-payments.sh` / `pnpm smoke:payments`) verifying signed `orderCode: 123` webhook probe, invalid signature `401` rejection, metrics presence, and kill-switch `503` vs webhook `200` invariant (also covered by unit test in `payment-settlement.service.spec.ts`).
- [ ] Import alert rules & dashboard into staging/production Grafana/Prometheus and run `pnpm outbox:inspect` / `outbox:retry` against live staging DB.

### 4. Production Canary & Public Launch
- [ ] Deploy DB migration (`pnpm db:migrate`) and seed `payment_products` with public packs set `is_active = false` and one admin-only 2,000 VND canary pack.
- [ ] Deploy `quiz_backend` with `PAYMENTS_ENABLED=true`, `PAYMENT_GATEWAY_ADAPTER=payos`; register production webhook URL in PayOS dashboard (confirm `200 OK` probe).
- [ ] Execute 1 live 2,000 VND production canary purchase from a non-admin test account (so admin can also smoke-test refund if desired); verify 1:1 parity across PayOS dashboard, `payment_orders`, `coin_transactions`, `user_wallets`, and Resend email.
- [ ] Deactivate canary pack, activate public VND coin packs (`500` / `1,500` / `5,000` coins), set `NEXT_PUBLIC_PAYMENTS_ENABLED=true`, and deploy `quiz_frontend`.
- [ ] Verify emergency kill-switch behavior: toggling `PAYMENTS_ENABLED=false` rejects new `POST /payments/orders` with `503` while **continuing to settle in-flight webhooks and reconciliation**.

---

## Expected Outcome

PayOS VietQR payments live in production with proven bank-to-coin settlement, automated missed-webhook healing, real-time monitoring, and a tested kill-switch.

---

## Acceptance Criteria

- [ ] All 6 staging live-bank smoke scenarios pass and are documented.
- [ ] Production canary order reconciles 1:1 across PayOS, Postgres ledger, and email receipt.
- [ ] All P1/P2 Prometheus alerts are active and tested.
- [ ] Daily `PaymentAuditScheduler` and `CoinReconciliationSchedulerService` both report zero drift after 24 hours.

---

## Potential Risks

- **WAF / Cloudflare Bot Fight Mode blocking PayOS webhooks:** Whitelist `/api/v1/payments/webhooks/payos` from bot challenges while relying strictly on cryptographic HMAC-SHA256 signature verification.
- **PayOS webhook URL change during cutover:** Never switch webhook URLs while active pending links exist without keeping reconciliation enabled to catch any in-flight transfers.

---

## Future Extension Note: Phase 2 (International `USD` & Auto-Renewing Pro Subscriptions)

When ready to expand globally or add auto-renewing QuizHub Pro memberships:
1. Add `payment_customers` and `subscriptions` tables referencing `users` and `payment_orders`.
2. Implement `StripeGatewayAdapter` (or `PaddleGatewayAdapter`) implementing `PaymentGatewayPort` (`checkoutMode: 'redirect'`, raw-body HMAC verification already wired in `main.ts`).
3. Register `SubscriptionFulfillmentAdapter` in `PaymentFulfillmentRegistry`.
4. Existing `/payments/[orderId]` route automatically handles redirect checkout and return confirmation with zero breaking API changes.
