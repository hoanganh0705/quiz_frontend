---
name: quizhub-feature-architecture
description: >-
  Enforce QuizHub Frontend architectural standards, Single Source of Truth (SSOT)
  registries, Next.js 16 App Router boundaries, TanStack Query ownership, typed API
  service/error patterns, design-token discipline, and zero-dead-code hygiene whenever
  creating, extending, or refactoring features, routes, services, hooks, or components
  in this repository.
---

# QuizHub Frontend — Feature Architecture & Compliance Guide

Activate this skill whenever adding a new feature, creating a route under `src/app/`, writing a service or TanStack Query hook under `src/features/`, or refactoring existing frontend modules.

For the full directory of authoritative Single Source of Truth (SSOT) modules, see [references/ssot-registry.md](./references/ssot-registry.md).

---

## 1. Module Boundaries & App Router Structure

Enforce strict one-way dependencies: `src/app/` → `src/features/` → `src/shared/` & `src/components/` & `src/lib/`.

1. **Zero Inverted Imports:** NEVER import from `@/app/**` inside `src/features/**`, `src/shared/**`, `src/components/**`, or `src/lib/**`. Shared shells, headers, and page views belong in `src/features/<domain>/components/` or `src/features/<domain>/pages/`.
2. **Thin Route Entrypoints (`src/app/`):** Keep `page.tsx` files as thin Server Components (10–30 lines) that export `metadata` via `buildMetadata(...)`, wrap client views in `<Suspense fallback={<Loading />}>`, and render a single `<FeaturePage />` component from `src/features/<domain>/`.
3. **Colocate Route Boundaries:** Every new feature route group or dynamic segment should pair `page.tsx` with a matching `loading.tsx` (mirroring the exact outer `PAGE_CONTAINER_CLASS` to guarantee `CLS = 0`) and rely on or extend `error.tsx`.
4. **No Double-Decoding `params`:** Next.js App Router already decodes dynamic route `params`. Never wrap `params.id` / `params.attemptId` in `decodeURIComponent()` again.
5. **No Competing Routes:** Never maintain two pages that edit or display the same resource. Consolidate onto one canonical route and use Next.js `redirect()` / `permanentRedirect()` from legacy paths.

---

## 2. Single Source of Truth (SSOT) Checklist

Before introducing any new route, navigation item, permission, validation rule, or broadcast channel, register it in the authoritative source listed in [references/ssot-registry.md](./references/ssot-registry.md):

- **Routes & Auth Gating:** Add protected prefixes, auth-only prefixes, chrome-hidden paths, or public sitemap entries to `src/shared/config/routes.ts`. Never duplicate route arrays inside `src/proxy.ts`, `LayoutShell.tsx`, or `src/app/sitemap.ts`.
- **Protected Route SEO:** All authenticated pages belong under `src/app/(protected)/`, inherit `robots: { index: false, follow: false }` from `(protected)/layout.tsx`, and pass `noIndex: true` to `buildMetadata(...)`. Never expose protected or auth routes in `sitemap.ts`.
- **Sidebar, Admin Nav & Breadcrumbs:** Register app navigation in `APP_NAV_GROUPS` (`src/shared/layout/constants.ts`) and admin navigation in `ADMIN_NAV_REGISTRY` (`src/features/admin/config/admin-nav-registry.ts`). Never render clickable breadcrumb links for non-routable intermediate segments.
- **Auth, RBAC & Validation:**
  - Use `useAuthSession()` / `useAuthState()` for session state and `useAdminRole()` for admin/moderator role checks (supporting `moderator`, `admin`, and `super_admin`).
  - Document permissions in `ADMIN_PERMISSION_DESCRIPTIONS` (`src/features/admin/permissions.ts`) rather than duplicating role copy.
  - Reuse `passwordPolicySchema` (`src/features/auth/forms/schemas/password.schema.ts`) for all password forms.
  - Never attempt to set `HttpOnly` cookies from browser JS.
- **Cross-Tab Sync:** Use `createBroadcastChannel` (`src/lib/broadcast/create-channel.ts`). Never hand-roll raw `BroadcastChannel` + `localStorage` fallback code.

---

## 3. API Services, Error Handling & TypeScript

1. **Orval SDK & `unwrapEnvelope`:**
   - Place HTTP calls in `src/features/<domain>/services/<domain>.service.ts`.
   - Call generated SDK functions from `@/lib/api` and unwrap `{ data?: T }` envelopes with `unwrapEnvelope(response, "<Action> response missing data envelope")` from `@/lib/api`.
   - Let TypeScript infer exact Orval return types (or annotate with generated `*Result["data"]`). **Forbidden:** `: Promise<unknown>` on typed endpoints.
   - **Forbidden:** Direct `import ... from "axios"` outside `src/lib/api/**`. If using `customInstance.request`, type configs via `Parameters<typeof customInstance.request>[0]`.
2. **Real `ApiError` Instances Only:**
   - **Forbidden:** `as unknown as ConstructorParameters<typeof ApiError>[0]` and `{ status: 0, message } as unknown as ApiError`.
   - In services/helpers, throw `ApiError.fromInput({ status, code, message })`.
   - In hooks/components, convert unknown errors with `coerceToApiError(err)` from `@/lib/api`.
   - To remap an error's domain code without losing HTTP status/title/requestId getters, use `apiError.withCode(nextCode)` — NEVER object-spread an `ApiError` (`{ ...apiError }`).
3. **ID Projection:** Use `projectWithId(items, "entityId")` from `@/lib/api` directly on interface DTO arrays (`projectWithId` accepts `T extends object`, so no `as unknown as readonly Record<string, unknown>[]` casts are needed).
4. **Backend DTO Alignment:** Always inspect the generated Orval DTOs under `src/lib/api/generated/schemas/` before building forms or UI payloads. Never invent client-only payload keys that the backend discards or rejects.

---

## 4. TanStack Query & State Ownership

1. **Single Query-Key Factory per Domain:** Export one `<DOMAIN>_KEYS` / `<DOMAIN>_CACHE_KEYS` object per feature (`src/features/<domain>/query-keys.ts` or `types/`). Every read hook and mutation invalidator in that domain must consume the same factory.
2. **Targeted Cache Invalidation:** Invalidate only the specific affected domain keys on mutation success. **Forbidden:** calling `queryClient.invalidateQueries()` with no filter.
3. **Never Cache Viewer-Derived State in Shared Fetchers:** Keep user-relative derivations (e.g., `deriveRole(detail, currentUserId)`, `viewerIsOwner`) inside `useMemo` outside `queryFn` so cached server payloads cannot poison another user's view.
4. **No Infinite Loading Deadlocks:** Every auth-gated query must set `enabled: Boolean(isAuthenticated && ...)` and return `isLoading: false` when disabled or unauthenticated.
5. **Respect Rules of Hooks:** Never place `useEffect`, `useMemo`, `useCallback`, or `useState` after an early `return`.

---

## 5. Layout Shell, Styling & Import Order

1. **Canonical Page Shell (`AGENTS.md` Rule 1):**
   - Standard pages inside `LayoutShell` and their `loading.tsx` skeletons MUST use `PAGE_CONTAINER_CLASS` (`"min-h-screen w-full text-foreground p-4 md:p-8 lg:p-12"` via `src/shared/layout/constants.ts`).
   - Do NOT wrap shell pages in ad-hoc outer `max-w-* mx-auto` containers.
   - Open pages with `<header>` containing `<h1>` (`text-2xl md:text-3xl font-bold tracking-tight text-foreground`) and a concise `text-sm sm:text-base text-muted-foreground` subtitle, with `space-y-6` or `space-y-8` vertical cadence.
2. **Design Tokens & Typography (`AGENTS.md` Rule 2):**
   - Never hardcode hex colors or raw inline `style={{ ... }}` for colors/spacing. Map dynamic accents (badges, medals, collection colors) to semantic Tailwind utility class maps (e.g., `getCollectionColorClasses`).
   - Apply `font-mono tabular-nums` to all numeric metrics (ranks, scores, XP, percentages, timers, counts).
   - Use standard radii: `rounded-md` controls, `rounded-xl` cards/panels, `rounded-full` badges/avatars.
3. **Import Ordering:** Strictly follow `.agents/skills/import-order/SKILL.md` (single top-of-file import block, numbered groups 0–10 separated by one blank line, alphabetical within each group, type-only imports in Group 9).

---

## 6. Dead Code & Deprecation Policy

- **Delete, Do Not Deprecate:** When replacing a component, hook, service, or route, verify zero remaining references and **delete the superseded implementation immediately**. Do NOT leave `@deprecated` stubs, orphaned barrels, or legacy copies in the codebase.
- **No Stripped Feature-Flag Stubs:** Never commit `if (false)` / `!false` branches or unused `PLACEHOLDER_RESULT` constants.

---

## 7. Mandatory Verification Workflow

Before finishing any new feature or refactor, run these checks and confirm zero regressions:

```bash
# 1. Architectural invariants (all must return no matches)
grep -rn "@/app/" src/features/ src/shared/ src/lib/
grep -rnE "ConstructorParameters<typeof ApiError>|as unknown as ApiError" src/ --exclude="*.spec.*" --exclude="*.test.*"
grep -rnE "if \(false\)|!false\b|@deprecated" src/ --exclude-dir=generated --exclude="*.spec.*" --exclude="*.test.*"

# 2. Lint affected files
pnpm exec eslint <modified-or-created-files>

# 3. TypeScript check (0 errors in non-test code and touched specs)
pnpm type-check

# 4. Unit & integration tests for affected domains
pnpm exec vitest run <affected-feature-paths>

# 5. Production build check (for new routes, layouts, or cross-cutting changes)
pnpm build
```
