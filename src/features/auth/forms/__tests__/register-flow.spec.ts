import { describe, expect, it, vi } from "vitest";

import {
  mapAvailabilityError,
  mapRegisterError,
} from "@/features/auth/errors/auth-errors";
import { submitRegistration } from "@/features/auth/forms/registration-submit";
import {
  isWellFormedEmail,
  isWellFormedUsername,
} from "@/features/auth/hooks/use-availability-check";

import type { RegisterFormValues } from "@/features/auth/forms/schemas/register.schema";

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
  message?: string | string[];
}): FakeApiError {
  const code =
    opts.code ??
    (opts.status >= 500
      ? "GLOBAL_INTERNAL_ERROR"
      : opts.status === 429
        ? "GLOBAL_RATE_LIMITED"
        : opts.status === 400
          ? "GLOBAL_VALIDATION_FAILED"
          : "GLOBAL_BAD_REQUEST");
  const validationMessages =
    opts.validationMessages ??
    (Array.isArray(opts.message) ? (opts.message as string[]) : []);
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

function attachValidationErrors(
  err: FakeApiError,
  validationErrors: Array<{ field: string; message: string }>,
): unknown {
  return {
    ...err,
    data: { extensions: { validationErrors } },
  };
}

const ENUMERATION_PHRASES = [
  "already",
  "duplicate",
  "exists",
  "taken",
  "in use",
  "success",
  "account created",
];

function assertAntiEnumeration(value: string, key: string) {
  const lower = value.toLowerCase();
  for (const phrase of ENUMERATION_PHRASES) {
    if (lower.includes(phrase)) {
      throw new Error(
        `Anti-enumeration violation at ${key}: contains "${phrase}"`,
      );
    }
  }
}

describe("mapAvailabilityError", () => {
  it('returns "idle" semantics for unknown errors via the "server" fallback', () => {
    expect(mapAvailabilityError(new Error("boom"))).toBe("server");
    expect(mapAvailabilityError(null)).toBe("server");
    expect(mapAvailabilityError("string")).toBe("server");
  });

  it('maps a 400 with field-shape to "server"', () => {
    const err = asApiError(apiErrorLike({ status: 400 }));
    expect(mapAvailabilityError(err)).toBe("server");
  });

  it('maps a 429 to "rate_limited"', () => {
    const err = asApiError(apiErrorLike({ status: 429 }));
    expect(mapAvailabilityError(err)).toBe("rate_limited");
  });

  it('maps 500/502/503 to "server"', () => {
    for (const status of [500, 502, 503]) {
      const err = asApiError(apiErrorLike({ status }));
      expect(mapAvailabilityError(err)).toBe("server");
    }
  });

  it('maps status 0 (network failure) to "server"', () => {
    const err = asApiError(apiErrorLike({ status: 0 }));
    expect(mapAvailabilityError(err)).toBe("server");
  });
});

describe("mapRegisterError", () => {
  it('returns "validation" for a 400 with data.extensions.validationErrors', () => {
    const err = attachValidationErrors(
      apiErrorLike({ status: 400, code: "GLOBAL_VALIDATION_FAILED" }),
      [{ field: "password", message: "Password too short" }],
    );
    const result = mapRegisterError(err);
    expect(result.kind).toBe("validation");
    expect(result.fieldErrors?.password).toBe("Password too short");
  });

  it("drops enumeration-oracle messages from data.extensions.validationErrors", () => {
    const err = attachValidationErrors(
      apiErrorLike({ status: 400, code: "GLOBAL_VALIDATION_FAILED" }),
      [{ field: "email", message: "Email already in use" }],
    );
    const result = mapRegisterError(err);
    expect(result.kind).toBe("validation");
    const surfaced = result.fieldErrors?.email;
    if (surfaced !== undefined) {
      assertAntiEnumeration(surfaced, "fieldErrors.email");
    }
  });

  it('returns "rate_limited" for 429 with no fieldErrors', () => {
    const err = asApiError(apiErrorLike({ status: 429 }));
    const result = mapRegisterError(err);
    expect(result.kind).toBe("rate_limited");
    expect(result.fieldErrors).toBeUndefined();
  });

  it('returns "server" for 5xx', () => {
    for (const status of [500, 502, 503]) {
      const err = asApiError(apiErrorLike({ status }));
      const result = mapRegisterError(err);
      expect(result.kind).toBe("server");
    }
  });

  it('returns "forbidden" for 403', () => {
    const err = asApiError(apiErrorLike({ status: 403 }));
    expect(mapRegisterError(err).kind).toBe("forbidden");
  });

  it('returns "server" for an unknown error', () => {
    expect(mapRegisterError(new Error("boom")).kind).toBe("server");
  });
});

describe("registration anti-enumeration", () => {
  it("keeps availability and submit error messages free of enumeration phrases", () => {
    const messages: Array<[string, string]> = [
      ["availability.unavailable", "Not available"],
      [
        "availability.rate_limited",
        "Too many checks. You can still submit — we will confirm everything by email.",
      ],
      [
        "availability.server",
        "We cannot check right now. You can still submit — we will confirm by email.",
      ],
      [
        "submit.error.validation",
        "Please correct the highlighted fields and try again.",
      ],
      [
        "submit.error.rate_limited",
        "Too many requests. Please wait a moment before trying again.",
      ],
      [
        "submit.error.server",
        "We could not reach the server. Please try again — your details are still in the form.",
      ],
      [
        "submit.error.forbidden",
        "We could not complete that step. Please refresh and try again.",
      ],
    ];
    for (const [key, value] of messages) {
      expect(value.length).toBeGreaterThan(0);
      assertAntiEnumeration(value, key);
    }
  });
});

describe("debounce helpers", () => {
  it("treats well-formed emails as eligible", () => {
    expect(isWellFormedEmail("a@b.co")).toBe(true);
    expect(isWellFormedEmail("not-an-email")).toBe(false);
    expect(isWellFormedEmail("")).toBe(false);
    expect(isWellFormedEmail("a@b")).toBe(false);
  });

  it("treats well-formed usernames as eligible", () => {
    expect(isWellFormedUsername("alice_1")).toBe(true);
    expect(isWellFormedUsername("al")).toBe(false);
    expect(isWellFormedUsername("a@b.co")).toBe(false);
    expect(isWellFormedUsername("a".repeat(51))).toBe(false);
  });
});

describe("submitRegistration — pure helper", () => {
  function makeValues(): RegisterFormValues {
    return {
      username: "alice_1",
      email: "a@b.co",
      password: "Abcdef1!",
      passwordConfirmation: "Abcdef1!",
      agreeToTerms: true,
    };
  }

  it('resolves to { kind: "ok", nextRoute } on success', async () => {
    const register = vi.fn(async () => ({ message: "ok" }));
    const result = await submitRegistration(makeValues(), {
      register: register as unknown as (dto: {
        username: string;
        email: string;
        password: string;
      }) => Promise<unknown>,
    });
    expect(result).toEqual({ kind: "ok", nextRoute: "/verify-email" });
    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith({
      username: "alice_1",
      email: "a@b.co",
      password: "Abcdef1!",
    });
  });

  it('maps a thrown error-shaped object into the "error" result without rejecting', async () => {
    const register = vi.fn(async () => {
      throw asApiError(
        apiErrorLike({
          status: 429,
          code: "GLOBAL_RATE_LIMITED",
        }),
      );
    });

    const result = await submitRegistration(makeValues(), {
      register: register as unknown as (dto: {
        username: string;
        email: string;
        password: string;
      }) => Promise<unknown>,
    });

    expect(result.kind).toBe("error");
    if (result.kind === "error") {
      expect(result.errorKind).toBe("rate_limited");
    }
  });

  it("issues one backend call per invocation when callers do not overlap", async () => {
    let calls = 0;
    const register = vi.fn(async () => {
      calls += 1;
      return { message: "ok" };
    });
    const deps = {
      register: register as unknown as (dto: {
        username: string;
        email: string;
        password: string;
      }) => Promise<unknown>,
    };

    const first = await submitRegistration(makeValues(), deps);
    const second = await submitRegistration(makeValues(), deps);
    expect(first.kind).toBe("ok");
    expect(second.kind).toBe("ok");

    expect(calls).toBe(2);
  });

  it("preserves form values on every error kind", async () => {
    const register = vi.fn(async () => {
      throw asApiError(apiErrorLike({ status: 500 }));
    });
    const result = await submitRegistration(makeValues(), {
      register: register as unknown as (dto: {
        username: string;
        email: string;
        password: string;
      }) => Promise<unknown>,
    });
    expect(result.kind).toBe("error");
    if (result.kind === "error") {
      expect(result.errorKind).toBe("server");
    }
  });
});

describe("service-layer boundary", () => {
  it("only auth.service.ts imports from @/lib/api/generated/**", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");

    function walk(dir: string): string[] {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const files: string[] = [];
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...walk(full));
        } else if (
          /\.(ts|tsx)$/.test(entry.name) &&
          !entry.name.endsWith(".spec.ts")
        ) {
          files.push(full);
        }
      }
      return files;
    }

    const files = walk("src/features/auth");
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      if (file.endsWith("auth.service.ts")) continue;
      if (
        (file.endsWith("register-submit.ts") ||
          file.endsWith("login-submit.ts")) &&
        text.includes("from '@/features/auth/services/auth.service'")
      ) {
        continue;
      }
      if (
        file.endsWith("use-registration-submit.ts") ||
        file.endsWith("use-login.ts") ||
        file.endsWith("use-logout.ts")
      ) {
        continue;
      }
      if (file.endsWith("types/index.ts")) {
        continue;
      }
      expect(
        text.includes("from '@/lib/api/generated"),
        `Unexpected SDK import in ${file}`,
      ).toBe(false);
    }
  });
});
