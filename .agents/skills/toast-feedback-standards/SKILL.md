---
name: toast-feedback-standards
description: >-
  Enforce consistent, human-friendly toast notifications across all QuizHub
  Frontend pages, mutations, dialogs, and user actions. Complements
  form-ux-standards with semantic toast variants, centralized API error
  formatting (formatErrorForToast / pushErrorToast), a toast-vs-inline decision
  matrix, and anti-pattern guards against silent failures.
---

# QuizHub Toast & Action Feedback Standards

Activate this skill whenever implementing, reviewing, or refactoring any user-triggered async action, mutation, dialog, clipboard action, or pagination/refresh control in `src/app/`, `src/features/`, or `src/components/shell/`.

---

## 1. Canonical Toast Primitives (SSOT)

Always use the single-source toast APIs — never build ad-hoc toast banners or hand-roll HTTP error string parsing:

- **Provider & Hook**: `useToast()` from `@/providers/ToastProvider` (or `@/providers`)
  - `toast.error(title, body?, durationMs?)` — `variant: "error"`, `role="alert"`, `aria-live="assertive"`, default `6000ms`
  - `toast.warning(title, body?, durationMs?)` — `variant: "warning"`, `role="alert"`, `aria-live="polite"`, default `5500ms`
  - `toast.success(title, body?, durationMs?)` — `variant: "success"`, `role="status"`, `aria-live="polite"`, default `4000ms`
  - `toast.info(title, body?, durationMs?)` — `variant: "info"`, `role="status"`, `aria-live="polite"`, default `4500ms`
  - `toast.push({ title, body, variant, durationMs })` — full control
- **Error Formatting**: `formatErrorForToast(caught, fallbackTitle)` and `pushErrorToast(toast, caught, fallbackTitle)` from `@/lib/toast`
  - Coerces `ApiError`, Axios errors, and client `Error` instances into clear, human-readable `{ title, body, variant }`.
  - Automatically maps `429` → `warning` (with `retryAfter` wait copy), `401` → session expired, `403` → permission denied, `404` → not found, `5xx` → safe server-error copy (never leaks stack traces or DB internals), and `status === 0` network errors → connection problem copy.
- **Built-in Safeguards**: `ToastProvider` automatically deduplicates identical `variant + title + body` toasts pushed within `1500ms` and caps visible toasts at `4` (evicting the oldest).

---

## 2. Toast vs. Inline Decision Matrix

| Scenario | Required UX | Rationale |
| --- | --- | --- |
| **Any user-triggered mutation failure** (create, edit, delete, publish, follow/unfollow, vote, bookmark, friend/block, message, checkout, join/leave, register/withdraw, report, upload, export, clipboard copy) | **Error Toast** via `pushErrorToast(toast, err, "...")` | Visible regardless of scroll position, modal state, or optimistic rollback. |
| **Action succeeds & visual context disappears** (modal closes, row removed, route redirects — e.g. password reset → `/login`, draft created → `/edit`, delete, revoke, unblock, withdraw, report, logout) | **Success Toast** via `toast.success(...)` | Confirms the action completed when the element or screen is gone. |
| **Partial failure or non-blocking fallback** (e.g. onboarding profile sync failed during redirect, local-only logout, partial bulk save) | **Warning Toast** via `toast.warning(...)` | Tells the user what succeeded and what still needs attention. |
| **Manual `Refresh` or `Load More` failure when items are already visible** | **Error Toast** via `pushErrorToast(...)` | Preserves loaded rows instead of wiping the list with a full-screen error card. |
| **Synchronous field / Zod schema validation** (`fieldState.error`) | **Inline field message** (only toast on submit if validation errors may be off-screen) | Keeps validation anchored to the input. |
| **Initial page-load query error** (`0` items loaded on mount) | **Inline `ErrorState` with Retry button** (no auto-toast on mount) | Prevents toast spam when the page already displays a full error state. |

---

## 3. Forbidden Anti-Patterns

1. **No Silent `catch {}` Blocks on User Actions**: Never catch and ignore errors in click/submit/keyboard handlers. Either call `pushErrorToast(toast, err, "...")` or rethrow to an error handler that does.
2. **No Auto-Closing Modals That Hide Async Errors**: Never call `setOpen(false)` or rely on Radix `AlertDialogAction` auto-close *before* an async mutation settles unless failure is guaranteed to surface via `pushErrorToast`.
3. **No Errors Rendered Behind Open Modals**: Never render an inline error banner in the parent page while a confirmation modal remains open on top of it.
4. **No Narrow Error-Code Whitelists That Drop 4xx/5xx/Network Errors**: Never write `if (code.startsWith("GLOBAL_")) toast.push(...)` and ignore all other error codes — always fall back to `pushErrorToast(toast, err, "...")`.
5. **No Fake Success Toasts in `catch` Blocks**: Never push a `"Saved"` or `"Cleared"` toast inside an error handler.
6. **No Raw Technical Strings or HTTP Status Codes**: Never display raw HTTP status codes (`Code: 409`, `Error 500`, `Status: 400`, `Failed (409)`), raw machine error codes (`{error.code}`), `"UnknownError"`, or `"Request failed with status code 500"` in visible UI text, result cards, or toasts. Always map errors to plain, human-readable explanations (keep `data-error-code` as a non-visible DOM attribute if tests need it, and use `RequestIdBanner` only for support correlation IDs).
7. **Handle Duplicate / Conflict (`409`) Actions with a Clean Toast**: When a user tries to add an item that already exists (e.g., adding an already-bookmarked quiz to a collection), surface a clean `toast.info` / `toast.warning` message (e.g., `"Already in collection"`) instead of replacing the modal with a red failure screen or `"Retry failed"` panel.

---

## 4. Pre-Completion Audit Checklist

Before finishing any feature, page, or mutation task:

1. Check for silent catches in interactive components:
   `rg -n "catch\s*\{\s*\}" src/features/ src/components/shell/`
2. Verify every `useToast()` call specifies a semantic `variant` or uses `toast.error` / `toast.warning` / `toast.success` / `toast.info` / `pushErrorToast`.
3. Verify destructive/redirecting actions emit a `success` toast and failed actions emit an `error` or `warning` toast.
4. Run `pnpm type-check`, `pnpm exec vitest run`, and `pnpm exec eslint` on touched files.
