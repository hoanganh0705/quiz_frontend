import { describe, expect, it, vi } from "vitest";

import {
  AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS,
  AUTH_OAUTH_INVALID_TOKEN,
  AUTH_OAUTH_LINKING_REQUIRED,
} from "@/features/auth/errors/oauth-error-codes";
import { mapGoogleLoginError } from "@/features/auth/errors/oauth-error-mapper";

import { googleLoginSubmit } from "../google-login-submit";

import type { LoginResponseDto } from "@/lib/api/generated/schemas/loginResponseDto";
import type { ClearAuthTokenFn } from "@/lib/auth/auth-cookies";
import type { GoogleLoginSubmitDeps } from "../google-login-submit";

function makeLoginResponse(
  overrides: Partial<LoginResponseDto> = {},
): LoginResponseDto {
  return {
    userId: "user-123",
    username: "testuser",
    email: "test@example.com",
    accessToken: "access-token-abc",
    sessionId: "session-123",
    ...overrides,
  };
}

function makeSuccessResult(
  payload: LoginResponseDto = makeLoginResponse(),
): LoginResponseDto {
  return payload;
}

function makeStubGoogleLogin(
  result: LoginResponseDto,
): (idToken: string) => Promise<LoginResponseDto> {
  return vi.fn().mockResolvedValue(result);
}

function makeStubClearAuthToken() {
  return vi.fn();
}

function asDeps(deps: {
  googleLogin: (idToken: string) => Promise<LoginResponseDto>;
  clearAuthToken: ReturnType<typeof vi.fn>;
}): GoogleLoginSubmitDeps {
  return {
    googleLogin: deps.googleLogin,
    clearAuthToken: deps.clearAuthToken as unknown as ClearAuthTokenFn,
  };
}

describe("googleLoginSubmit", () => {
  describe("success path", () => {
    it('returns { kind: "success", user } on success', async () => {
      const payload = makeLoginResponse();
      const deps = asDeps({
        googleLogin: makeStubGoogleLogin(makeSuccessResult(payload)),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("valid-google-token", deps);

      expect(result.kind).toBe("success");
      if (result.kind === "success") {
        expect(result.user).toEqual(payload);
      }
    });

    it("clearAuthToken is NOT called by googleLoginSubmit itself", async () => {
      const clearAuthTokenMock = makeStubClearAuthToken();
      const deps = asDeps({
        googleLogin: makeStubGoogleLogin(makeSuccessResult()),
        clearAuthToken: clearAuthTokenMock,
      });

      await googleLoginSubmit("valid-google-token", deps);

      expect(clearAuthTokenMock.mock.calls.length).toBe(0);
    });

    it("passes idToken to googleLogin", async () => {
      const idToken = "my-google-id-token-123";
      const deps = asDeps({
        googleLogin: makeStubGoogleLogin(makeSuccessResult()),
        clearAuthToken: makeStubClearAuthToken(),
      });

      await googleLoginSubmit(idToken, deps);

      expect(deps.googleLogin).toHaveBeenCalledWith(idToken);
    });

    it("returns correct user data shape", async () => {
      const payload = makeLoginResponse({
        userId: "user-456",
        email: "different@example.com",
      });
      const deps = asDeps({
        googleLogin: makeStubGoogleLogin(makeSuccessResult(payload)),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("token", deps);

      if (result.kind === "success") {
        const data = result.user as unknown as LoginResponseDto;
        expect(data.userId).toBe("user-456");
        expect(data.email).toBe("different@example.com");
      } else {
        throw new Error("Expected success");
      }
    });
  });

  describe("error path — oauth-specific errors", () => {
    it("AUTH_OAUTH_INVALID_TOKEN → invalid_token", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue({
          code: "AUTH_OAUTH_INVALID_TOKEN",
          status: 401,
          isValidationError: false,
          isServerError: false,
          validationMessages: [],
        }),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("expired-token", deps);

      expect(result.kind).toBe("error");
      expect((result as { kind: "error"; errorKind: string }).errorKind).toBe(
        "invalid_token",
      );
    });

    it("AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS → account_conflict", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue({
          code: "AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS",
          status: 409,
          isValidationError: false,
          isServerError: false,
          validationMessages: [],
        }),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("any-token", deps);

      expect(result.kind).toBe("error");
      expect((result as { kind: "error"; errorKind: string }).errorKind).toBe(
        "account_conflict",
      );
    });

    it("AUTH_OAUTH_LINKING_REQUIRED → linking_required", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue({
          code: "AUTH_OAUTH_LINKING_REQUIRED",
          status: 400,
          isValidationError: false,
          isServerError: false,
          validationMessages: [],
        }),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("any-token", deps);

      expect(result.kind).toBe("error");
      expect((result as { kind: "error"; errorKind: string }).errorKind).toBe(
        "linking_required",
      );
    });
  });

  describe("error path — retryable errors", () => {
    it("429 → retryable", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue({
          code: "GLOBAL_RATE_LIMITED",
          status: 429,
          isValidationError: false,
          isServerError: false,
          validationMessages: [],
        }),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("any-token", deps);

      expect(result.kind).toBe("error");
      expect((result as { kind: "error"; errorKind: string }).errorKind).toBe(
        "retryable",
      );
    });

    it("5xx → retryable", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue({
          code: "GLOBAL_INTERNAL_ERROR",
          status: 500,
          isValidationError: false,
          isServerError: true,
          validationMessages: [],
        }),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("any-token", deps);

      expect(result.kind).toBe("error");
      expect((result as { kind: "error"; errorKind: string }).errorKind).toBe(
        "retryable",
      );
    });

    it("network error → retryable", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue({
          code: "",
          status: 0,
          isValidationError: false,
          isServerError: false,
          validationMessages: [],
        }),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("any-token", deps);

      expect(result.kind).toBe("error");
      expect((result as { kind: "error"; errorKind: string }).errorKind).toBe(
        "retryable",
      );
    });

    it("unknown error → retryable", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue(new Error("unexpected error")),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("any-token", deps);

      expect(result.kind).toBe("error");
      expect((result as { kind: "error"; errorKind: string }).errorKind).toBe(
        "retryable",
      );
    });
  });

  describe("dependency injection", () => {
    it("uses default deps when not provided", async () => {
      const { defaultGoogleLoginSubmitDeps } =
        await import("../google-login-submit");

      expect(defaultGoogleLoginSubmitDeps).toBeDefined();
      expect(typeof defaultGoogleLoginSubmitDeps.googleLogin).toBe("function");
      expect(typeof defaultGoogleLoginSubmitDeps.clearAuthToken).toBe(
        "function",
      );
    });

    it("allows custom googleLogin implementation", async () => {
      const customGoogleLogin = vi.fn().mockResolvedValue(makeSuccessResult());
      const deps = asDeps({
        googleLogin: customGoogleLogin,
        clearAuthToken: makeStubClearAuthToken(),
      });

      await googleLoginSubmit("custom-token", deps);

      expect(customGoogleLogin).toHaveBeenCalledWith("custom-token");
    });
  });

  describe("never rejects", () => {
    it("rejects from googleLogin are swallowed and returned as error result", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue(new Error("network failure")),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("any-token", deps);

      expect(result.kind).toBe("error");
    });

    it("returns result synchronously on thrown non-Error values", async () => {
      const deps = asDeps({
        googleLogin: vi.fn().mockRejectedValue("string error"),
        clearAuthToken: makeStubClearAuthToken(),
      });

      const result = await googleLoginSubmit("any-token", deps);

      expect(result.kind).toBe("error");
    });
  });
});

interface FakeApiError {
  code: string;
  status: number;
  isValidationError: boolean;
  isServerError: boolean;
  validationMessages: string[];
}

function apiErrorLike(opts: {
  status: number;
  code?: string;
  validationMessages?: string[];
}): FakeApiError {
  const code =
    opts.code ??
    (opts.status >= 500
      ? "GLOBAL_INTERNAL_ERROR"
      : opts.status === 429
        ? "GLOBAL_RATE_LIMITED"
        : opts.status === 401
          ? "AUTH_INVALID_TOKEN"
          : opts.status === 400
            ? "GLOBAL_VALIDATION_FAILED"
            : "GLOBAL_BAD_REQUEST");
  const validationMessages = opts.validationMessages ?? [];
  return {
    code,
    status: opts.status,
    isValidationError:
      code === "GLOBAL_VALIDATION_FAILED" || validationMessages.length > 0,
    isServerError: opts.status >= 500,
    validationMessages,
  };
}

function asApiError(shape: FakeApiError): unknown {
  return shape;
}

describe("mapGoogleLoginError", () => {
  it("AUTH_OAUTH_INVALID_TOKEN → invalid_token", () => {
    const err = asApiError(
      apiErrorLike({ status: 401, code: AUTH_OAUTH_INVALID_TOKEN }),
    );
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("invalid_token");
  });

  it("AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS → account_conflict", () => {
    const err = asApiError(
      apiErrorLike({ status: 409, code: AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS }),
    );
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("account_conflict");
  });

  it("AUTH_OAUTH_LINKING_REQUIRED → linking_required", () => {
    const err = asApiError(
      apiErrorLike({ status: 400, code: AUTH_OAUTH_LINKING_REQUIRED }),
    );
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("linking_required");
  });

  it("429 → retryable", () => {
    const err = asApiError(apiErrorLike({ status: 429 }));
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("500 → retryable", () => {
    const err = asApiError(apiErrorLike({ status: 500 }));
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("502 → retryable", () => {
    const err = asApiError(apiErrorLike({ status: 502 }));
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("503 → retryable", () => {
    const err = asApiError(apiErrorLike({ status: 503 }));
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("network error (status 0) → retryable", () => {
    const err = asApiError(apiErrorLike({ status: 0, code: "NETWORK_ERROR" }));

    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("network error without code → retryable", () => {
    const err = asApiError({
      code: "",
      status: 0,
      isValidationError: false,
      isServerError: false,
      validationMessages: [],
    });
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("null input → retryable", () => {
    const result = mapGoogleLoginError(null);
    expect(result.kind).toBe("retryable");
  });

  it("undefined input → retryable", () => {
    const result = mapGoogleLoginError(undefined);
    expect(result.kind).toBe("retryable");
  });

  it("plain object without ApiError shape → retryable", () => {
    const result = mapGoogleLoginError({ message: "something went wrong" });
    expect(result.kind).toBe("retryable");
  });

  it("string input → retryable", () => {
    const result = mapGoogleLoginError("error string");
    expect(result.kind).toBe("retryable");
  });

  it("Error object → retryable", () => {
    const result = mapGoogleLoginError(new Error("network failure"));
    expect(result.kind).toBe("retryable");
  });

  it("unknown error code with 401 → retryable", () => {
    const err = asApiError(apiErrorLike({ status: 401, code: "UNKNOWN_CODE" }));
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("unknown error code with 400 → retryable", () => {
    const err = asApiError(
      apiErrorLike({ status: 400, code: "SOME_VALIDATION" }),
    );
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("error with missing validationMessages → retryable", () => {
    const err = {
      code: "GLOBAL_INTERNAL_ERROR",
      status: 500,
      isValidationError: false,
      isServerError: true,
    } as unknown;
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("error with missing isServerError → retryable", () => {
    const err = {
      code: "GLOBAL_INTERNAL_ERROR",
      status: 500,
      isValidationError: false,
      validationMessages: [],
    } as unknown;
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("retryable");
  });

  it("maps to correct kind regardless of validationMessages content", () => {
    const err = asApiError(
      apiErrorLike({
        status: 400,
        code: AUTH_OAUTH_LINKING_REQUIRED,
        validationMessages: ["some validation message"],
      }),
    );
    const result = mapGoogleLoginError(err);
    expect(result.kind).toBe("linking_required");
  });
});
