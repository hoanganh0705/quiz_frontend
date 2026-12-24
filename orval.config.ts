import { defineConfig } from "orval";

const OPENAPI_TARGET =
  process.env.OPENAPI_SPEC_URL ??
  "http://localhost:8080/api/v1/docs/openapi.json";

const MUTATOR = {
  path: "./src/lib/api/core/custom-instance.ts",
  name: "orvalCustomInstance",
};

export default defineConfig({
  quiz: {
    input: {
      target: OPENAPI_TARGET,
      validation: false,
    },
    output: {
      target: "./src/lib/api/generated",
      schemas: "./src/lib/api/generated/schemas",
      client: "axios",
      mode: "tags-split",
      clean: false,
      prettier: true,
      override: {
        mutator: MUTATOR,
      },
    },
  },
  quizHooks: {
    input: {
      target: OPENAPI_TARGET,
      validation: false,
    },
    output: {
      target: "./src/lib/api/generated/hooks",
      schemas: "./src/lib/api/generated/schemas",
      client: "react-query",
      mode: "tags-split",
      clean: true,
      prettier: false,
      override: {
        mutator: MUTATOR,
        query: {
          useQuery: true,
          useMutation: true,
        },
      },
    },
  },
});
