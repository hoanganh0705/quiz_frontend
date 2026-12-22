# QuizHub Frontend — Authoritative SSOT Registry

Always reuse or extend these canonical files rather than defining parallel constants, helpers, or schemas.

| Concern | Authoritative File | Key Exports & Usage |
|---|---|---|
| **Environment Config** | `src/shared/config/env.ts` | `env` — single typed gateway for `apiUrl`, `wsUrl` (falls back to `apiUrl`), `siteUrl`, `storagePublicUrl`, `googleClientId` |
| **Observability / Sentry** | `src/lib/observability/telemetry.ts` & `src/lib/observability/admin-telemetry.ts` | `captureException`, `addBreadcrumb`, `redactValue`, `CAPTURE_SURFACES`, `CAPTURE_REASONS`, admin & social telemetry wrappers (plus `src/features/social/lib/social-telemetry.ts`) |
| **Toast Notifications & Error Formatting** | `src/providers/ToastProvider.tsx` (`src/providers/index.ts`) & `src/lib/toast/index.ts` | `<ToastProvider />` (mounted in root `src/app/layout.tsx`), `useToast()` (`push`, `dismiss`, `error`, `success`, `warning`, `info`), `formatErrorForToast()`, `pushErrorToast()` |
| **App Shell Chrome** | `src/components/shell/index.ts` | `<LayoutShell>`, `<AppHeader>`, `<AppSidebar>`, `<AppBreadcrumbs>`, `<ModeToggle>`, `<FollowedLookupHydrator>`, `<QuickSearch>`, `<ShortcutsHelpModal>` — sole UI chrome layer permitted to compose features |
| **Route Classification & Safe Redirects** | `src/shared/config/routes.ts` | `PROTECTED_ROUTE_PREFIXES`, `AUTH_ROUTE_PREFIXES`, `CHROME_HIDDEN_PREFIXES`, `PUBLIC_SITEMAP_ROUTES`, `LOGIN_ROUTE`, `LEGAL_ROUTES`, `matchesRoutePrefix()`, `isSafeRedirectTarget()`, `resolveSafeRedirectPath()` — consumed by `src/proxy.ts`, `src/shared/layout/constants.ts`, `LayoutShell.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`, and all auth/sign-in prompts |
| **Page Shell & Gutters** | `src/shared/layout/constants.ts` | `PAGE_CONTAINER_CLASS`, `PAGE_GUTTER_CLASS` — consumed by all `LayoutShell` pages, `loading.tsx` skeletons, `RouteGateSkeleton`, and `AppBreadcrumbs.tsx` |
| **SEO Metadata** | `src/shared/lib/seo.ts` | `buildMetadata({ title, description, path, noIndex })`, `siteConfig` — pass `noIndex: true` for all protected routes |
| **App Navigation** | `src/shared/layout/constants.ts` | `APP_NAV_GROUPS` — single source for `AppSidebar.tsx`, quick navigation, and breadcrumbs |
| **Admin Navigation & Breadcrumbs** | `src/features/admin/config/admin-nav-registry.ts` | `ADMIN_NAV_REGISTRY` — single source for `useAdminNav.ts`, `AdminBreadcrumb.tsx`, and `/admin` hub |
| **Admin RBAC & Permissions** | `src/features/admin/permissions.ts` | `ADMIN_PERMISSION_DESCRIPTIONS`, `ADMIN_ROLE_PERMISSIONS` — drives `AdminRoleGuard`, `useAdminRole`, and role docs |
| **Auth Infra Bridge & Session** | `src/lib/auth/index.ts`, `src/features/auth/hooks/use-auth-session.ts`, `src/features/auth/hooks/use-auth-session-id.ts` & `src/features/auth/hooks/use-auth-identity.ts` | Framework-level `auth-cookies.ts`, `verification-flag.ts`, `refresh-error-codes.ts`, and `deletion-bridge.ts` consumed by `lib/api` & `lib/realtime`; `useAuthSession()` (single session state selector over TanStack Query), `useAuthSessionId()`, `useAuthIdentity()` |
| **Auth Shared UI & Availability** | `src/features/auth/components/{auth-split-layout,auth-card-layout,password-input,password-strength-meter,recovery-email-view}.tsx`, `src/features/auth/forms/fields/availability-indicator.tsx` & `src/features/auth/hooks/use-availability-check.ts` | `<AuthSplitLayout>`, `<AuthCardLayout>`, `<AuthCardSkeleton>`, `<PasswordInput>`, `<PasswordStrengthMeter>`, `<RecoveryEmailView>`, `<AvailabilityIndicator>`, `useAvailabilityCheck()` |
| **Cooldown Timer Hook** | `src/shared/hooks/use-cooldown-timer.ts` | `useCooldownTimer()` — leak-free 1s interval countdown shared across auth recovery, question editor, comments, and search rate-limit UI |
| **Entity Detail & Search State UI** | `src/shared/ui/{EntityQuizGrid,EntityFollowButtonSlot,EntityDetailErrorState}.tsx` & `src/shared/ui/search/index.ts` | `<EntityQuizGrid>`, `<EntityFollowButtonSlot>`, `<EntityDetailNotFound>`, `<EntityDetailErrorState>`, `<SearchEmptyState>`, `<SearchErrorState>`, `<SearchResultSkeleton>`, `<SearchRateLimitState>` |
| **Attempt Result Surface** | `src/features/attempts/pages/AttemptResultView.tsx` | `<AttemptResultView mode="detail" \| "result" />` — single result/review surface for both `/quiz-history/[attemptId]` and `/quizzes/[idOrSlug]/results` |
| **Quizzes Authoring & Metric Rails** | `src/features/quizzes/services/quizzes.service.ts`, `src/features/quizzes/hooks/useMyQuizzes.ts` & `src/features/quizzes/components/HomeMetricRail.tsx` | Unified quiz + question + home-bundle service, `useMyQuizzes({ tab })`, `<HomeMetricRail variant="popular" \| "trending" />`, `PUBLISH_MIN_QUESTIONS` (`types/publish.types.ts`) |
| **Auth Error Codes & Account Deletion** | `src/features/auth/errors/auth-error-codes.ts` & `src/features/auth/lifecycle/deletion-finalization.ts` | `AUTH_ERROR_CODES`, `DELETION_ERROR_CODES`, `PASSWORD_ERROR_CODES`, `SESSION_ERROR_CODES`, `runDeletionFinalization()`, `clearAllDeletionCaches()`, `finalizeDeletedAccountAuthMarkers()` |
| **Auth Form Schemas & Password Policy** | `src/features/auth/forms/schemas/password.schema.ts` & `src/features/auth/forms/schemas/recovery-email.schema.ts` | `passwordPolicySchema`, `PASSWORD_CHECKS` (min 8 chars + complexity rules) — consumed by register, reset-password, and change-password flows; `recoveryEmailSchema` — consumed by forgot-password & resend-verification |
| **Slug Validation & Derivation** | `src/lib/forms/regex.ts` | `SLUG_REGEX`, `isValidSlug()`, `deriveSlug()` — single source for categories, quizzes, and admin forms |
| **Debounce Utility Hook** | `src/shared/hooks/use-debounced-value.ts` | `useDebouncedValue()`, `DEFAULT_DEBOUNCE_WINDOW_MS`, `clampDebounceWindow()` — shared across search, filters, and social discovery |
| **Difficulty Badge & Tokens** | `src/shared/ui/DifficultyBadge.tsx` | `DIFFICULTY_STYLES`, `normalizeDifficulty()`, `getDifficultyStyle()`, `<DifficultyBadge />` — semantic Emerald / Amber / Rose styling across quiz cards, filters, and onboarding |
| **Entity Gradients & Formatting** | `src/shared/utils/entity-decoration.ts`, `src/shared/utils/format-duration.ts` & `src/shared/utils/date-utils.ts` | `ENTITY_CARD_GRADIENTS`, `gradientFromId()`, `initialsFromId()`, `formatDurationSeconds()`, `formatDurationMs()`, `formatShortDate()`, `formatRelativeTime()`, `formatTimestamp()` |
| **QR Code Utility & SVG** | `src/shared/utils/qr-matrix.ts` & `src/shared/ui/QrCodeSvg.tsx` | `createQrMatrix()`, `qrMatrixToSvgPath()`, `<QrCodeSvg />` |
| **Category Card Primitive** | `src/components/primitives/CategoryCard/CategoryCard.tsx` | `<CategoryCard />` (`CategoryCardItem` structural prop) — single card primitive for home, categories directory, and trending rails |
| **Quiz Completion Gate** | `src/features/attempts/hooks/useHasCompletedQuizAttempt.ts` | `useHasCompletedQuizAttempt()` — single source for checking whether the authenticated user has completed a quiz (used by review gating) |
| **API Client, Unwrap & Errors** | `src/lib/api/index.ts` | Generated SDK getters (`getQuizzes`, `getCategories`, etc.), `unwrapEnvelope`, `inspectEnvelope` (`core/unwrap.ts`), `ApiError`, `isApiError`, `coerceToApiError`, `projectWithId` |
| **Cross-Tab Broadcast & Realtime Invalidation** | `src/lib/broadcast/create-channel.ts`, `src/lib/broadcast/tab-id.ts` & `src/lib/realtime/cross-tab-invalidation.ts` | `createBroadcastChannel`, `getCurrentTabId`, and `REALTIME_INVALIDATION_CHANNEL` — unified `BroadcastChannel` factory & invalidation bus |
| **Domain Query Keys** | `src/features/<domain>/query-keys.ts` (preferred) or `types/*.types.ts` | `AUTH_KEYS`, `QUIZ_KEYS`, `ATTEMPT_KEYS`, `DAILY_CHALLENGE_KEYS`, `CATEGORY_KEYS`, `SEARCH_KEYS`, `COMMENT_KEYS`, `REVIEW_KEYS` (+ `invalidateReviewCaches`), `BOOKMARK_KEYS`, `NOTIFICATION_CACHE_KEYS`, `INSTANCE_CACHE_KEYS`, `SOCIAL_CACHE_KEYS`, `CATEGORY_ADMIN_LIST_KEY` |
| **Bookmark Color Tokens** | `src/features/bookmarks/types/index.ts` | `getCollectionColorClasses(collection)` — maps preset colors to theme-safe Tailwind utility classes (`badgeBg`, `iconText`, `accentBar`) |
| **Legal Documents** | `src/features/legal/index.ts` | `TERMS_OF_SERVICE_DOCUMENT`, `PRIVACY_POLICY_DOCUMENT`, `<LegalDocumentView />`, `<TermsOfServicePage />`, `<PrivacyPolicyPage />` — zero-JS RSC legal routes (`/terms`, `/privacy`) |
| **SSR Quiz Detail Memoization** | `src/features/quizzes/services/quiz-ssr.ts` | `getQuizByIdOrSlugCached` (`React.cache`) — per-request deduplicated quiz lookup shared between `generateMetadata` and `quizzes/[idOrSlug]/page.tsx` |
| **Followed Category Lookups** | `src/features/categories/hooks/useFollowedCategories.ts` & `src/components/shell/FollowedLookupHydrator.tsx` | Domain followed-set hook hydrated once by `FollowedLookupHydrator` in `src/app/(public)/layout.tsx` |
| **Public & Protected Error Boundaries** | `src/app/(public)/error.tsx`, `src/app/(protected)/layout.tsx` & `src/app/(protected)/error.tsx` | `PAGE_CONTAINER_CLASS`-aligned route error boundaries (`public.error-boundary` / `protected.error-boundary`), default `robots: { index: false, follow: false }` on protected routes |
| **Admin Layout Shell** | `src/features/admin/components/AdminLayoutShell.tsx` | Admin shell, sidebar, header, and pathname observer (no per-route `*RouteHandoff` wrappers needed) |

## Feature Directory Template

When scaffolding a new domain `src/features/<domain>/`:

```text
src/features/<domain>/
├── components/        # Reusable domain UI components (semantic tokens, tabular-nums)
├── pages/             # Top-level client page views rendered by thin src/app/**/page.tsx files
├── hooks/             # TanStack Query read/mutation hooks (coerceToApiError, targeted invalidation)
├── services/          # Orval SDK wrappers using unwrapEnvelope()
├── schemas/           # Zod form validation schemas (reuse shared policies)
├── types/             # Domain view models & DTO adapters
├── query-keys.ts      # Single query-key factory for the domain
└── index.ts           # Clean public barrel (only export live modules)
```
