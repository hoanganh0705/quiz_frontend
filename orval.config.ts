import { defineConfig } from "orval";

export default defineConfig({
  quiz: {
    input: {
      target:
        process.env.OPENAPI_SPEC_URL ??
        "http://localhost:8080/api/v1/docs/openapi.json",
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
        mutator: {
          path: "./src/lib/api/core/custom-instance.ts",
          name: "orvalCustomInstance",
        },
      },
    },
  },
});
