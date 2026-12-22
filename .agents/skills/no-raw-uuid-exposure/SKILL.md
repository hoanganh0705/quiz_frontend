---
name: no-raw-uuid-exposure
description: Strictly bans displaying raw or truncated database UUIDs (quizVersionId, quizId, userId, orderId, questionId, playerId, etc.) in user-facing UI text, cards, subtitles, breadcrumbs, fallbacks, or toast/error messages. Enforces human-readable labels, version numbers, titles, usernames, and semantic contextual fallbacks instead.
---

# No Raw UUID Exposure (Frontend UX Standard)

Database primary keys (UUIDv4 / UUIDv7) are internal technical identifiers for routing, React keys, query cache keys, and API calls. **They must NEVER be rendered as visible copy to end users** — neither in full (`01a26d80-0b8c-7838-acb1-bbcb1b0513e2`) nor sliced/truncated (`#01a26d80…`, `01a26d80...13e2`).

Complements `form-ux-standards` (which bans UUID text inputs) and `toast-feedback-standards` (which requires human-readable error/feedback copy).

---

## 1. Forbidden Patterns

Never render raw or truncated entity UUIDs in visible JSX text, subtitles, table cells, badges, breadcrumbs, or fallback strings:

- **Forbidden — Version / Entity subtitles**:
  ```tsx
  <h3>Version {initialData.versionNumber}</h3>
  <p className="font-mono text-xs">{initialData.quizVersionId}</p>
  ```
- **Forbidden — Fallback to raw ID when display name/number is loading or missing**:
  ```tsx
  Version {version?.versionNumber ?? versionId}
  {entry.displayName || entry.playerId}
  userName: request.addresseeId.slice(0, 8)
  labels[result.quizId] || `Quiz ${result.quizId.slice(0, 8)}...`
  ```
- **Forbidden — Truncated UUID breadcrumbs**:
  ```tsx
  // AppBreadcrumbs showing `#01a26d80…` for `/my-quizzes/<uuid>/edit`
  return `#${segment.slice(0, 8)}…`;
  ```
- **Forbidden — Raw UUIDs in bulk result summaries or user-facing order cards**:
  ```tsx
  `${result.questionId.slice(0, 8)}...`
  `#${order.orderId.slice(0, 8)}`
  ```

---

## 2. Required Patterns

Always render human-readable domain attributes:

| Entity | Required Display Text | Safe Fallback (when loading/missing) |
|---|---|---|
| Quiz | `quiz.title` | `"Quiz"` or `"Untitled quiz"` |
| Quiz Version | `` `Version ${version.versionNumber}` `` + status badge / updated date | `"Draft version"` / `"Quiz version"` |
| Question | `` `Question ${index + 1}` `` or question prompt snippet | `` `Question #${position}` `` |
| User / Player | `displayName` / `@username` / `email` | `"Player"` / `"User"` / `"Unknown user"` |
| Payment Order | Product name (`product.name` / `productName`) + formatted amount & date | `"Order"` / `"Payment"` |
| Breadcrumb UUID segment | Contextual noun based on parent segment (`"Quiz"`, `"Version"`, `"Order"`, `"Collection"`, `"Attempt"`, `"Room"`, `"User"`, `"Details"`) | `"Details"` |

---

## 3. Allowed Technical Exceptions

Raw IDs are **only** permitted in:
1. **Non-visible technical attributes**: `key={item.id}`, `href={`/my-quizzes/${quizId}/edit`}`, `data-testid`, `data-*-id`, `aria-labelledby`, `htmlFor`, `<SelectItem value={id}>`.
2. **Forensic / Support-trace surfaces** (explicitly labeled and scoped to support/ops debugging):
   - HTTP `Request ID` / `Correlation ID` in error banners (`RequestIdBanner`) so users/admins can paste it into a support ticket.
   - Admin **Audit Log** forensic views (`/admin/audit`) where `actorId`, `targetId`, `requestId`, and `correlationId` are the audit record itself — still prefer showing human-readable actor/target names alongside or ahead of forensic IDs when available.

---

## 4. Verification Checklist

Before finishing any frontend UI task, verify:
1. No `.tsx` component renders `{*.quizVersionId}`, `{*.quizId}`, `{*.userId}`, `{*.playerId}`, `{*.questionId}`, `{*.categoryId}`, `{*.attemptId}`, or `.slice(0, 8)` of a UUID in visible user text.
2. Every loading or missing-data fallback uses a clean human noun (e.g., `"Quiz version"`, `"Player"`, `"Question #1"`), never an ID.
3. If the backend response lacks a human-readable field (e.g., `displayName`, `username`, `title`, `productName`), extend the backend DTO/mapper rather than displaying a raw UUID.
