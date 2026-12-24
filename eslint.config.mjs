import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const AXIOS_RESTRICTED_PATHS = [
  {
    name: "axios",
    message:
      "Import from '@/lib/api' instead of 'axios' directly. " +
      "The lib/api barrel owns the HTTP surface; only " +
      "src/lib/api/** is allowed to depend on axios.",
  },
];

const AXIOS_RESTRICTED_PATTERNS = [
  {
    group: ["axios/*"],
    message:
      "Import from '@/lib/api' instead of submodules of axios. " +
      "Use the re-exported customInstance / orvalCustomInstance " +
      "from the barrel.",
  },
];

const NO_APP_IMPORT_PATTERN = {
  group: ["@/app/*"],
  message:
    "Do not import from '@/app/*' outside route entrypoints. " +
    "Move shared logic into src/shared/, src/components/, or src/features/.",
};

const NO_FEATURES_IMPORT_PATTERN = {
  group: ["@/features/*"],
  message:
    "Lower architectural layers (src/lib, src/shared, src/components/ui) " +
    "must not depend on '@/features/*'. Move cross-feature composition to " +
    "src/components/shell/ or extract shared infrastructure into src/lib/ or src/shared/.",
};

const eslintConfig = [
  {
    ignores: [".agent/**", ".agents/**", "agent/**"],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/incompatible-library": "off",
      "react-hooks/preserve-manual-memoization": "off",
      "react-hooks/use-memo": "off",
      "@next/next/no-html-link-for-pages": "warn",

      "no-restricted-imports": [
        "error",
        {
          paths: AXIOS_RESTRICTED_PATHS,
          patterns: AXIOS_RESTRICTED_PATTERNS,
        },
      ],
    },
  },
  {
    files: [
      "src/features/**/*",
      "src/components/shell/**/*",
      "src/components/primitives/**/*",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: AXIOS_RESTRICTED_PATHS,
          patterns: [...AXIOS_RESTRICTED_PATTERNS, NO_APP_IMPORT_PATTERN],
        },
      ],
    },
  },
  {
    files: ["src/shared/**/*", "src/components/ui/**/*", "src/lib/**/*"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: AXIOS_RESTRICTED_PATHS,
          patterns: [
            ...AXIOS_RESTRICTED_PATTERNS,
            NO_APP_IMPORT_PATTERN,
            NO_FEATURES_IMPORT_PATTERN,
          ],
        },
      ],
    },
  },
  {
    files: ["src/lib/api/**/*"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [NO_APP_IMPORT_PATTERN, NO_FEATURES_IMPORT_PATTERN],
        },
      ],
    },
  },

  {
    files: ["src/features/**/*", "src/app/(public)/**/*"],
    ignores: ["**/*.spec.ts", "**/*.spec.tsx", "**/__tests__/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[object.name='data'][property.name='pagination']",
          message:
            "Reading 'data.pagination' in a feature or public page bypasses the " +
            "useCursorPaginated hook. Move the read into the fetcher " +
            "adapter at the SDK boundary; the rest of the component must consume " +
            "the hook's { items, hasMore, loadMore, … } result.",
        },
        {
          selector:
            "MemberExpression[object.name='meta'][property.name='pagination']",
          message:
            "Reading 'meta.pagination' in a feature or public page bypasses the " +
            "useCursorPaginated hook. Move the read into the fetcher " +
            "adapter at the SDK boundary; the rest of the component must consume " +
            "the hook's { items, hasMore, loadMore, … } result.",
        },
        {
          selector: "Identifier[name='nextCursor']",
          message:
            "Using 'nextCursor' directly in a feature or public page bypasses the " +
            "useCursorPaginated hook. The hook owns cursor handling; " +
            "consume the hook's { items, hasMore, loadMore, refresh } result " +
            "instead. The only allowed read is inside a fetcher adapter that " +
            "translates the SDK envelope to the hook's CursorPage shape.",
        },
      ],
    },
  },
  {
    files: [
      "src/features/quizzes/components/QuizCatalogMainContent.tsx",
      "src/features/quizzes/types/quiz-backend.ts",
      "src/features/categories/hooks/useCategoryQuizzes.ts",
      "src/features/tags/hooks/useTagQuizzes.ts",
      "src/features/tags/hooks/useTagsDirectory.ts",
      "src/features/quizzes/hooks/useQuizzesList.ts",
      "src/features/daily-challenge/types/dto.ts",
      "src/features/daily-challenge/hooks/__tests__/useDailyChallengeHistory.spec.tsx",
      "src/features/daily-challenge/hooks/useDailyChallengeHistory.ts",
      "src/features/daily-challenge/services/daily-challenge.service.ts",
      "src/features/daily-challenge/services/__tests__/daily-challenge.service.spec.ts",
      "src/features/quizzes/hooks/useMyQuizzes.ts",
      "src/features/quizzes/types/my-quizzes.ts",
      "src/features/comments/hooks/useQuizComments.ts",
      "src/features/comments/hooks/__tests__/useQuizComments.spec.tsx",
      "src/features/reviews/hooks/useQuizReviews.ts",
      "src/features/reviews/hooks/__tests__/useQuizReviews.spec.tsx",
      "src/features/reviews/types/review.types.ts",
      "src/features/reviews/hooks/useReviewGate.ts",
      "src/features/reviews/hooks/__tests__/useHelpfulReview.spec.tsx",
      "src/features/instances/hooks/useInstancePlayers.ts",
      "src/features/instances/types/instance.types.ts",
      "src/features/instances/hooks/__tests__/useInstancePlayers.spec.tsx",
      "src/features/social/hooks/useFollowers.ts",
      "src/features/social/hooks/useFollowing.ts",
      "src/features/social/hooks/useFriends.ts",
      "src/features/social/hooks/useBlockedUsers.ts",
      "src/features/social/hooks/useIncomingRequests.ts",
      "src/features/social/hooks/useOutgoingRequests.ts",
      "src/features/social/types/relationship.ts",
      "src/features/social/dto-adapters.ts",
      "src/features/social/services/mutuals.service.ts",
      "src/features/social/services/activity.service.ts",
      "src/features/social/hooks/useMutualFriends.ts",
      "src/features/social/hooks/useMutualFollowers.ts",
      "src/features/social/hooks/useUserActivity.ts",
      "src/features/admin/services/review-moderation.service.ts",
      "src/features/admin/services/comment-moderation.service.ts",
      "src/features/admin/review-moderation/hooks/useReviewReports.ts",
      "src/features/admin/comment-moderation/hooks/useCommentReports.ts",
      "src/features/social/services/feed.service.ts",
      "src/features/payments/services/payments.service.ts",
      "src/features/attempts/types/attempt-history.types.ts",
      "src/features/daily-challenge/services/daily-challenge.service.spec.ts",
      "src/features/notifications/hooks/useNotifications.ts",
      "src/features/notifications/hooks/__tests__/useNotifications.spec.tsx",
      "src/features/notifications/services/__tests__/notifications.service.spec.ts",
      "src/features/notifications/types/notification.types.ts",
      "src/features/quizzes/hooks/useQuizVersions.ts",
      "src/features/quizzes/hooks/__tests__/useMyQuizzes.spec.tsx",
      "src/features/quizzes/hooks/__tests__/useMyQuizzesDrafts.spec.tsx",
      "src/features/quizzes/hooks/__tests__/useMyQuizzesPublished.spec.tsx",
      "src/features/users/hooks/useMyActivity.ts",
      "src/features/users/hooks/useUserQuizzes.ts",
      "src/features/users/services/users.profile.service.ts",
    ],
    rules: {
      "no-restricted-syntax": "off",
    },
  },
  {
    files: [
      "src/components/shell/**/*",
      "src/components/primitives/**/*",
    ],
    ignores: ["**/*.spec.ts", "**/*.spec.tsx", "**/__tests__/**"],
    rules: {
      "no-restricted-syntax": [
        "warn",
        {
          selector: "JSXOpeningElement[name.name='button']",
          message:
            "Prefer <Button> from '@/components/ui/Button' instead of raw HTML <button> so canonical Neo-Brutalist hover/active press and focus-visible tokens stay consistent.",
        },
      ],
    },
  },
];

export default eslintConfig;
