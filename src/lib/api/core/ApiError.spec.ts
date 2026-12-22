import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/core/ApiError";
import {
  KNOWN_ERROR_CODES,
  SYNTHESIZED_ERROR_CODES,
  isKnownErrorCode,
} from "@/lib/api/error-codes";
import { coerceToApiError } from "@/lib/api/error-coercion";

import fixture401 from "./__fixtures__/problem-detail/401-unauthorized.json?raw";
import fixture404 from "./__fixtures__/problem-detail/404-not-found.json?raw";
import fixture409 from "./__fixtures__/problem-detail/409-conflict.json?raw";
import fixture422 from "./__fixtures__/problem-detail/422-validation.json?raw";
import fixture429 from "./__fixtures__/problem-detail/429-too-many.json?raw";
import fixtureUnknown from "./__fixtures__/problem-detail/unknown-code.json?raw";

import type { AxiosError, AxiosResponse } from "axios";
import type { ErrorCode } from "@/lib/api/error-codes";

function buildAxiosErrorLike(fixtureJson: string): AxiosError<unknown> {
  const body = JSON.parse(fixtureJson) as Record<string, unknown>;
  const status = typeof body.status === "number" ? body.status : 0;

  const response = {
    data: body,
    status,
    statusText: typeof body.title === "string" ? body.title : "Error",
  } as AxiosResponse;

  const err = {
    name: "AxiosError",
    message: "Request failed",
    response,
    isAxiosError: true,
    toJSON: () => ({}),
  } as AxiosError<unknown>;

  return err;
}

describe("ApiError — RFC 7807 fixtures", () => {
  it("decodes the 404-not-found fixture", () => {
    const apiError = new ApiError(buildAxiosErrorLike(fixture404));

    expect(apiError.code).toBe("QUIZ_NOT_FOUND");
    expect(apiError.title).toBe("Not Found");
    expect(apiError.detail).toBe("Quiz with slug trivia-101 not found");
    expect(apiError.instance).toBe("/api/v1/quizzes/trivia-101");
    expect(apiError.requestId).toBe("req-001");
    expect(apiError.correlationId).toBe("req-001");
    expect(apiError.status).toBe(404);
    expect(apiError.isValidationError).toBe(false);
    expect(apiError.isNotFound).toBe(true);
    expect(apiError.isServerError).toBe(false);

    expect(apiError.statusCode).toBe(404);
    expect(apiError.error).toBe("Not Found");
    expect(apiError.message).toBe("Quiz with slug trivia-101 not found");
    expect(apiError.path).toBe("");
    expect(apiError.method).toBe("");
    expect(apiError.validationMessages).toEqual([]);
  });

  it("decodes the 401-unauthorized fixture", () => {
    const apiError = new ApiError(buildAxiosErrorLike(fixture401));

    expect(apiError.code).toBe("AUTH_INVALID_CREDENTIALS");
    expect(apiError.title).toBe("Unauthorized");
    expect(apiError.detail).toBe("Invalid email or password");
    expect(apiError.instance).toBe("/api/v1/auth/login");
    expect(apiError.requestId).toBe("req-002");
    expect(apiError.correlationId).toBe("req-002");
    expect(apiError.status).toBe(401);
    expect(apiError.isValidationError).toBe(false);
    expect(apiError.isUnauthorized).toBe(true);
    expect(apiError.isForbidden).toBe(false);

    expect(apiError.statusCode).toBe(401);
    expect(apiError.validationMessages).toEqual([]);
  });

  it("decodes the 409-conflict fixture", () => {
    const apiError = new ApiError(buildAxiosErrorLike(fixture409));

    expect(apiError.code).toBe("QUIZ_SLUG_CONFLICT");
    expect(apiError.title).toBe("Conflict");
    expect(apiError.detail).toBe("A quiz with slug trivia-101 already exists");
    expect(apiError.instance).toBe("/api/v1/quizzes");
    expect(apiError.requestId).toBe("req-003");
    expect(apiError.correlationId).toBe("req-003");
    expect(apiError.status).toBe(409);
    expect(apiError.isValidationError).toBe(false);
    expect(apiError.isConflict).toBe(true);

    expect(apiError.statusCode).toBe(409);
  });

  it("decodes the 422-validation fixture", () => {
    const apiError = new ApiError(buildAxiosErrorLike(fixture422));

    expect(apiError.code).toBe("GLOBAL_VALIDATION_FAILED");
    expect(apiError.title).toBe("Bad Request");
    expect(apiError.status).toBe(422);
    expect(apiError.isValidationError).toBe(true);
    expect(apiError.isUnprocessableEntity).toBe(true);

    expect(apiError.validationMessages).toEqual([]);

    expect(apiError.detail).toContain("Validation failed");

    expect(apiError.validationMessages).toHaveLength(0);
  });

  it("decodes the 429-too-many fixture", () => {
    const apiError = new ApiError(buildAxiosErrorLike(fixture429));

    expect(apiError.code).toBe("AUTH_RATE_LIMITED");
    expect(apiError.title).toBe("TooManyRequests");
    expect(apiError.detail).toBe(
      "Too many login attempts. Please try again later.",
    );
    expect(apiError.instance).toBe("/api/v1/auth/login");
    expect(apiError.requestId).toBe("req-005");
    expect(apiError.correlationId).toBe("req-005");
    expect(apiError.status).toBe(429);
    expect(apiError.isValidationError).toBe(false);

    expect(apiError.statusCode).toBe(429);
  });

  it("falls back to synthesized code when extensions.code is absent", () => {
    const apiError = new ApiError(buildAxiosErrorLike(fixtureUnknown));

    expect(apiError.code).toBe("GLOBAL_NOT_FOUND");
    expect(apiError.title).toBe("Not Found");
    expect(apiError.status).toBe(404);
    expect(apiError.requestId).toBe("req-006");
    expect(apiError.correlationId).toBe("req-006");
    expect(apiError.isNotFound).toBe(true);
  });
});

describe("ApiError code type contract", () => {
  it('ApiError["code"] is assignable to ErrorCode (compile-time)', () => {
    const apiError = new ApiError({
      name: "AxiosError",
      message: "",
      isAxiosError: true,
      toJSON: () => ({}),
    } as unknown as ConstructorParameters<typeof ApiError>[0]);

    if (false as boolean) {
      const _narrow: typeof apiError.code = apiError.code;

      const _typed: ErrorCode = apiError.code;
      expect(_narrow).toBeDefined();
      expect(_typed).toBeDefined();
    }
    expect(true).toBe(true);
  });

  it("ErrorCode type guard narrows correctly (runtime)", () => {
    expect(SYNTHESIZED_ERROR_CODES.length).toBeGreaterThanOrEqual(9);

    expect(KNOWN_ERROR_CODES.length).toBeGreaterThanOrEqual(131);

    expect(isKnownErrorCode("QUIZ_NOT_FOUND")).toBe(true);
    expect(isKnownErrorCode("GLOBAL_INTERNAL_ERROR")).toBe(true);
    expect(isKnownErrorCode("MADE_UP_CODE")).toBe(false);

    expect(isKnownErrorCode("ADMIN_FORBIDDEN")).toBe(true);
    expect(isKnownErrorCode("IRREVERSIBLE_CONFIRM_REQUIRED")).toBe(true);
    expect(isKnownErrorCode("RANKING_RECALCULATION_FAILED")).toBe(true);
  });

  it("ApiError.code surfaces the synthesized fallback for unknown extensions.code", () => {
    const apiError = new ApiError({
      name: "AxiosError",
      message: "",
      isAxiosError: true,
      response: {
        data: {
          type: "https://api.quiz.local/problems/not-found",
          title: "Not Found",
          status: 404,
          detail: "Resource not found",
          instance: "/api/v1/quizzes/missing",
          extensions: {
            requestId: "req-006",
            timestamp: "2026-07-29T08:00:00Z",
          },
        },
        status: 404,
        statusText: "Not Found",
      },
      toJSON: () => ({}),
    } as unknown as ConstructorParameters<typeof ApiError>[0]);

    expect(apiError.code).toBe("GLOBAL_NOT_FOUND");
    expect(isKnownErrorCode(apiError.code)).toBe(true);
  });
});

describe("coerceToApiError", () => {
  it("passes ApiError instances through unchanged", () => {
    const original = ApiError.fromInput({
      status: 404,
      code: "QUIZ_NOT_FOUND",
      message: "Quiz not found",
    });
    const coerced = coerceToApiError(original);

    expect(coerced).toBe(original);
    expect(coerced.code).toBe("QUIZ_NOT_FOUND");
    expect(coerced.status).toBe(404);
  });

  it("decodes axios-shaped errors via ApiError.fromAxios", () => {
    const response = {
      data: {
        status: 401,
        title: "Unauthorized",
        detail: "Invalid email or password",
        extensions: { code: "AUTH_INVALID_CREDENTIALS", requestId: "req-100" },
      },
      status: 401,
      statusText: "Unauthorized",
    } as AxiosResponse;

    const axiosLike = {
      name: "AxiosError",
      message: "Request failed",
      response,
      isAxiosError: true,
      toJSON: () => ({}),
    } as AxiosError<unknown>;

    const coerced = coerceToApiError(axiosLike);
    expect(coerced.code).toBe("AUTH_INVALID_CREDENTIALS");
    expect(coerced.status).toBe(401);
    expect(coerced.requestId).toBe("req-100");
    expect(coerced.detail).toBe("Invalid email or password");
  });

  it("decodes structural inputs via ApiError.fromInput", () => {
    const coerced = coerceToApiError({
      status: 500,
      code: "GLOBAL_INTERNAL_ERROR",
      message: "Synthetic envelope",
    });
    expect(coerced.code).toBe("GLOBAL_INTERNAL_ERROR");
    expect(coerced.status).toBe(500);
    expect(coerced.detail).toBe("Synthetic envelope");
  });

  it("synthesizes a GLOBAL_INTERNAL_ERROR envelope for unknown inputs", () => {
    const coerced = coerceToApiError("a string was thrown");
    expect(coerced.code).toBe("GLOBAL_INTERNAL_ERROR");
    expect(coerced.status).toBe(0);
    expect(coerced.detail).toBe("a string was thrown");
    expect(coerced.requestId).toBe("client-unknown");
  });

  it("synthesizes for `Error` instances preserving the message", () => {
    const coerced = coerceToApiError(new Error("boom"));
    expect(coerced.code).toBe("GLOBAL_INTERNAL_ERROR");
    expect(coerced.detail).toBe("boom");
  });

  it("synthesizes for `null` and `undefined`", () => {
    const fromNull = coerceToApiError(null);
    expect(fromNull.code).toBe("GLOBAL_INTERNAL_ERROR");
    expect(fromNull.detail).toBe("null");

    const fromUndefined = coerceToApiError(undefined);
    expect(fromUndefined.code).toBe("GLOBAL_INTERNAL_ERROR");
    expect(fromUndefined.detail).toBe("undefined");
  });
});
