import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * `.spec.ts` suites that exercise DOM/React Testing Library APIs (`renderHook`,
 * `localStorage`, `BroadcastChannel`, `document.cookie`, etc.) and therefore
 * require the `jsdom` environment. All `.spec.tsx` files automatically run in
 * `jsdom`; all remaining `.spec.ts` files run in `node`.
 */
const JSDOM_TS_SPECS = [
  "src/features/auth/utils/__tests__/clear-auth-state.spec.ts",
  "src/features/comments/hooks/__tests__/useCommentCacheMutations.spec.ts",
  "src/features/comments/hooks/__tests__/useCommentRealtime.spec.ts",
  "src/features/instances/stores/__tests__/instanceRealtime.store.spec.ts",
  "src/features/quizzes/hooks/__tests__/*.spec.ts",
  "src/features/search/hooks/__tests__/useDebouncedValue.spec.ts",
  "src/features/users/hooks/__tests__/*.spec.ts",
  "src/lib/api/__tests__/useOptimisticMutation.spec.ts",
  "src/lib/forms/__tests__/useDraftAutoSave.spec.ts",
  "src/lib/forms/__tests__/useQuizForm.spec.ts",
  "src/lib/realtime/__tests__/connection-registry.spec.ts",
  "src/lib/realtime/__tests__/cross-tab-invalidation.social-extension.spec.ts",
];

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          include: ["tests/unit/**/*.test.ts", "src/**/*.spec.ts"],
          exclude: [...JSDOM_TS_SPECS],
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          include: ["src/**/*.spec.tsx", ...JSDOM_TS_SPECS],
          environment: "jsdom",
          setupFiles: ["./src/components/primitives/__tests__/setup.ts"],
        },
      },
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
