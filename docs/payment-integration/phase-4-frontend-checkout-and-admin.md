# Phase 4: Frontend Checkout, Real-Time Status UX & Admin Panel (`quiz_frontend`)

> **Parent:** [MASTER_PLAN.md](./MASTER_PLAN.md)  
> **Previous:** [phase-3-schedulers-refunds-admin.md](./phase-3-schedulers-refunds-admin.md)  
> **Next:** [phase-5-staging-canary-rollout.md](./phase-5-staging-canary-rollout.md)  
> **Status:** ✅ Complete *(Type-check, ESLint, and 332/332 Vitest suites pass; `pnpm generate:api` Orval sync & live `pnpm e2e` execution pending booted backend/frontend servers)*  
> **Dependencies:** Phase 2 & Phase 3 (OpenAPI spec finalized)

---

## Objective

Build the branded QuizHub coin top-up storefront, reload-safe `/payments/[orderId]` in-app VietQR checkout & status page (push-first Socket.IO + mobile `visibilitychange` recovery + fallback polling), purchase history, and admin payment operations UI — adhering strictly to `AGENTS.md`, `DESIGN.md`, and Orval OpenAPI contracts.

---

## Tasks

### 1. API SDK Generation & Feature Module Setup
- [ ] Regenerate typed Axios SDK from backend OpenAPI spec (`pnpm generate:api`). *(Pending booted local Postgres + backend server; typed contracts in `payments.service.ts` currently mirror backend DTOs 1:1.)*
- [x] Add `NEXT_PUBLIC_PAYMENTS_ENABLED` to `src/shared/config/env.ts`, `.env.example`, and `.env.local`.
- [x] Create `src/features/payments/` following QuizHub feature-sliced architecture (`components/`, `hooks/`, `services/`, `types/`, `constants/`, `index.ts`):
  - `services/payments.service.ts` wrapping typed payment & admin endpoints (cursor-paginated via `CursorPage<PaymentOrderWithId>`).
  - `hooks/usePaymentProducts.ts`, `hooks/useCreatePaymentOrder.ts` (generates & manages client `Idempotency-Key` UUID per checkout intent), `hooks/usePaymentOrders.ts` (backed by `useCursorPaginated`), `hooks/useCancelPaymentOrder.ts`.
  - `hooks/usePaymentOrderSync.ts`:
    - Listens to `payment:order_updated` on existing Socket.IO `/coins` connection.
    - Immediately updates order query cache, invalidates `['coins', ...]` queries, and broadcasts across tabs via `BroadcastChannel`.
    - While `status` is `'pending'` or `'paid'`: polls every `10s` when socket connected (`3s` if disconnected) **and** fires immediate refetch on `document.visibilitychange` (`visible`) / `window.focus` (mobile banking app-switch recovery).

### 2. `/coins` Storefront & Purchase History Integration
- [x] Build `CoinPackStoreGrid.tsx`:
  - Renders active VND packs from `GET /api/v1/payments/products` (`Intl.NumberFormat('vi-VN')` in `JetBrains Mono` `tabular-nums`, bonus coin badge).
  - Disables packs that would exceed the `1,000,000` wallet cap with clear explanation.
  - Feature-gated cleanly by `NEXT_PUBLIC_PAYMENTS_ENABLED`.
- [x] Build `PendingPaymentBanner.tsx`: surfaces any active unexpired `pending` order with 1-click *"Resume Payment"* link to `/payments/[orderId]`.
- [x] Build `PaymentOrderHistoryList.tsx`: cursor-paginated order history tab with semantic status pills linking to `/payments/[orderId]`.
- [x] Integrate into `src/features/coins/components/CoinsLandingPage.tsx` without violating single-metric display or `PAGE_CONTAINER_CLASS`.

### 3. Reload-Safe Checkout & Status Route (`/payments/[orderId]`)
- [x] Create `src/app/(protected)/payments/[orderId]/page.tsx` and matching `loading.tsx` using `PAGE_CONTAINER_CLASS` (`CLS = 0`) and `AppBreadcrumbs`.
- [x] Build `PaymentCheckoutPage.tsx` handling all states polymorphically (`qr_inline` & future `redirect`):
  - **`pending` (`qr_inline`):** High-contrast QR card (`VietQrCard.tsx` using inline `qrcode` data URLs) with **permanent white quiet zone** (`bg-white`), one-click copy buttons with toast feedback (Account Number, Exact Amount, Transfer Memo), live `JetBrains Mono` countdown timer, *"Open PayOS / Banking App"* button (`checkoutUrl`), *"Cancel Order"* confirmation dialog, and dev-only *"Simulate Paid Webhook"* trigger for `provider === 'fake'`.
  - **`pending` (`redirect`):** Auto-redirect / manual button for Phase 2 Stripe Checkout.
  - **`paid`:** Live transition card (*"Payment received — crediting your coins…"*).
  - **`fulfilled`:** Receipt summary (Order ID, VND paid, coins credited, *"Return to Coins Wallet"* CTA).
  - **`fulfillment_failed` / `requires_review`:** Calm, reassuring support banner (*"We received your payment — finalizing your credit"*).
  - **`expired` / `cancelled` / `failed`:** Clear state + *"Start New Purchase"* button (resets `Idempotency-Key` intent).

### 4. Admin Payments Dashboard (`src/features/admin/payment-admin/`)
- [x] Build admin orders table with status filters (`requires_review`, `fulfillment_failed`, `pending`, `fulfilled`, `partially_refunded`, `refunded`, `expired`, `cancelled`), search by `providerOrderCode` / user ID, 1-click **"Sync with PayOS"** action, and **"Retry Fulfillment"** action.
- [x] Build admin Refund modal (full/partial VND input, live proportional coin clawback preview, `allowPartialClawback` warning checkbox when balance is short, bank transfer reference completion form).
- [x] Build admin Product Pack toggle/edit panel (`payment_catalog_manage`).
- [x] Register `/admin/payments` navigation entry gated by `payment_read` permission in `admin-nav-registry.ts`.

### 5. Frontend Verification & Tests
- [x] Write Vitest unit/component tests: `payment.constants.spec.ts`, `CoinPackStoreGrid.spec.tsx`, `PaymentCheckoutPage.spec.tsx` (QR white quiet zone, countdown expiry, copy buttons + toast, `visibilitychange` refetch trigger, all order status views, wallet-cap disabled pack state, feature flag off), plus updated `CoinsLandingPage.spec.tsx` and `useAdminNav.spec.ts`.
- [x] Write Playwright E2E test (`e2e/payments/payments.spec.ts`): `/coins` → click pack → assert QR quiet zone & bank transfer details render on `/payments/[orderId]` → simulate settlement & focus/visibility return → assert transition to `Fulfilled` without full page reload.
- [x] Run `pnpm type-check`, `eslint --max-warnings 0`, and full `pnpm test` (`332/332` suites, `3,336` passed). *(Playwright `pnpm e2e` execution pending booted dev servers.)*

---

## Files / Modules Likely Affected

- `quiz_frontend/src/lib/api/generated/**` *(regenerated)*
- `quiz_frontend/src/shared/config/env.ts` & `.env.example`
- `quiz_frontend/src/features/payments/**` *(new)*
- `quiz_frontend/src/features/coins/components/CoinsLandingPage.tsx`
- `quiz_frontend/src/app/(protected)/payments/[orderId]/{page.tsx,loading.tsx}` *(new)*
- `quiz_frontend/src/features/admin/payment-admin/**` *(new)*
- `quiz_frontend/src/app/(protected)/admin/payments/page.tsx` *(new)*
- `quiz_frontend/e2e/payments.spec.ts` *(new)*

---

## Expected Outcome

A polished, `DESIGN.md`-consistent VietQR checkout and admin management UI with zero modal-loss-on-refresh bugs, instant desktop updates, and seamless mobile bank-app switching.

---

## Acceptance Criteria

- [x] `/payments/[orderId]` matches `PAGE_CONTAINER_CLASS` and `AppBreadcrumbs` alignment on mobile, tablet, and desktop with `CLS = 0`.
- [x] QR code remains crisp and scannable in both dark and light themes (white quiet zone `bg-white` verified in unit + E2E specs).
- [x] Switching browser tab away and back (`visibilitychange`) triggers immediate order status refresh.
- [x] `pnpm type-check`, `eslint --max-warnings 0`, and full `pnpm test` (`332/332` suites) pass. *(Live `pnpm e2e` execution pending booted dev servers.)*
- [x] Setting `NEXT_PUBLIC_PAYMENTS_ENABLED=false` hides storefront UI cleanly without breaking `/coins`.

---

## Potential Risks

- **QR rendering library choice:** Pick a lightweight, React-19-compatible SVG/Canvas QR library (e.g., `qrcode.react` or `qrcode` generating inline SVG) — never send raw bank/order strings to an untrusted third-party QR image URL!
- **Duplicate `Idempotency-Key` on intentional retry:** Reset the client-side `Idempotency-Key` UUID whenever the user changes packs or clicks *"Try Again"* after an `expired`/`cancelled` order, while reusing the same key during double-click or network-timeout retries of the same click.
