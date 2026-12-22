---
name: form-ux-standards
description: >-
  Enforce human-friendly form and modal UX standards across QuizHub forms:
  dropdown selectors instead of raw entity UUID text inputs, manual-entry
  DateTimeInput with placeholder and trailing calendar icon instead of native
  datetime-local, and strict frontend + backend date/lead-time validation.
---

# QuizHub Form & Modal UX Standards

Activate this skill whenever creating, updating, or reviewing any form, dialog, or CRUD modal (especially in `src/features/admin/` or `src/features/*/components/`) that collects entity references, dates, or time windows.

---

## 1. Never Ask Users for Raw Entity UUIDs

Users cannot memorize or type database UUIDs (`categoryId`, `quizId`, `userId`, etc.).

- **Forbidden**: `<Input name="categoryId" placeholder="Optional" />` or labeling a field `"Category UUID"` / `"User ID"`.
- **Required**: Fetch the human-readable list via the feature's TanStack Query hook (e.g., `useCategoryAdminList()` or `useCategoriesRanked()`) and render a `<Select>` dropdown (`@/components/ui/Select`) displaying entity names while storing the ID as the option value.
- **Rules for Entity Dropdowns**:
  1. Sort options predictably (typically alphabetically by `name`).
  2. For optional fields, provide an explicit clear option using a non-empty sentinel value such as `"__none__"` (`None (No category)`) — Radix `SelectItem` rejects `value=""`.
  3. In **Edit** forms, if the saved ID is archived/deleted or absent from the fetched page, render a fallback `<SelectItem>` with the entity's display name (or `"Current <entity>"`) so the existing selection is never silently lost.
  4. When clearing an optional relation in an Edit form, send `null` (if supported by the backend update DTO) instead of omitting the field.
  5. Show a loading placeholder while fetching and an inline retry button on fetch error without blocking optional form submission.

---

## 2. Date & Time Inputs (`DateTimeInput` & `TimeInput`)

Browser-native `<input type="datetime-local">`, `<input type="date">`, and `<input type="time">` ignore `placeholder`, render awkward OS/browser-specific chrome (`mm/dd/yyyy, --:-- --`), and place picker icons inconsistently inside the input.

- **Forbidden**: `<Input type="datetime-local" ... />`, `<Input type="date" ... />`, `<Input type="time" ... />`, or raw `<select>` elements in forms/filters where users need readable placeholders, manual typing, and a consistent calendar/clock picker UI.
- **Required**: Use `<DateTimeInput>` (`mode="datetime"` or `mode="date"`) and `<TimeInput>` from `@/components/primitives`:
  - Renders a `type="text"` input with a clear format placeholder (`YYYY-MM-DD HH:mm`, `YYYY-MM-DD`, or `HH:mm`) in `font-mono tabular-nums` so users can type manually.
  - Anchors the `<Calendar />` or `<Clock />` icon button cleanly at the **trailing right end** inside the input bar (`right-1.5`).
  - Opens an accessible popover calendar / clock selector matching across the entire app, disables disallowed dates (`minDateTime` / `maxDateTime`), and keeps manual input and picker selection synchronized.
  - Uses `parseDateTimeInput` / `formatDateTimeInput` / `parseDateInput` / `formatDateInput` / `parseTimeInput` from `@/components/primitives` for strict calendar/time validation (rejecting invalid calendar rollovers like `2026-02-30`).
  - For URL-synced filters (like `/admin/audit`), hold local draft override state while the user types manually so incomplete strings are not cleared mid-keystroke.
- **Popover Positioning inside Modals & Grids**:
  - Set `popoverAlign="start"` on left-column fields and `popoverAlign="end"` on right-column fields in multi-column layouts so popovers never overflow modal or card edges.

---

## 3. Date & Lead-Time Validation (Frontend + Backend Parity)

Never allow past start times or rely solely on frontend checks for business scheduling rules.

- **Frontend Enforcement**:
  1. Pass `minDateTime` to `<DateTimeInput>` so disallowed dates (past dates and days violating lead-time rules) are disabled in the calendar UI.
  2. Show a concise hint beneath date fields explaining the format and rule (e.g., `Must be at least 1 day after today (YYYY-MM-DD HH:mm).`).
  3. Validate both `startAt` lead-time (e.g., `>= now + 24h` for new/rescheduled events) and `endAt > startAt` in the shared form validator before submission.
  4. Surface specific backend validation messages (`error.message` on `*_VALIDATION` error codes) instead of hiding them behind generic `"is invalid"` copy.
- **Backend Enforcement (`quiz_backend`)**:
  1. Validate date strings with `@IsDateString()` in request DTOs.
  2. Enforce lead-time and window invariants in the domain service (e.g., `MIN_START_LEAD_TIME_MS = 24 * 60 * 60 * 1000` on create and whenever `startAt` is modified on update), throwing a typed domain validation error with a clear `detail` message.
  3. On updates, avoid breaking unrelated edits (title, description, prize) to an upcoming entity whose existing `startAt` is already inside the lead-time window — only enforce the lead-time check when `startAt` is being created or changed.

---

## 4. Failed Actions & Upload Errors: Toast, Not Inline Retry Pills

When an asynchronous user action inside a form (such as an image upload, save, or mutation) fails, notify the user via a **toast** rather than cluttering the field with inline error text and a `RETRY` button.

- **Forbidden**: Rendering an inline server error message paired with a `RETRY` pill/button underneath a form control (e.g., `Upload failed: ... [RETRY]` inside `ImageUploadField`).
- **Required**:
  1. Surface failed async action errors using `useToast()` (`@/providers/ToastProvider`) together with `pushErrorToast(toast, err, "Fallback title")` (`@/lib/toast`) so every error uses the semantic `error` / `warning` variant and human-readable copy.
  2. Never overwrite or corrupt the bound form field value when an upload/action fails; let the user simply pick/submit again after seeing the toast.
  3. Reserve inline field messages strictly for synchronous/schema field validation (`fieldState.error?.message` or pre-submit client constraints like file-size caps).
  4. For full app-wide toast rules (variants, confirmation toasts, modal-closing rules, pagination errors, and forbidden anti-patterns), follow `.agents/skills/toast-feedback-standards/SKILL.md`.

---

## 5. Pre-Completion Form Audit Checklist

Before finishing any form or modal task:

1. Scan for raw ID inputs:
   `rg -n "UUID|Id\"" src/features/admin/ src/features/*/components/` — verify no user-facing `<Input>` asks for raw entity IDs.
2. Scan for native date/time inputs across the entire app:
   `rg -n 'type=["'\''](date|datetime-local|time|month|week)["'\'']' src/` — replace with `<DateTimeInput>` or `<TimeInput>`.
3. Verify failed async form/upload actions notify via `useToast()` rather than inline `RETRY` pills.
4. Verify Create and Edit forms share validation, formatting, and payload helpers (no duplicated validation blocks).
5. Verify frontend tests (`pnpm exec vitest run`), type-check (`pnpm type-check`), lint (`pnpm exec eslint`), and any corresponding backend service specs pass.
