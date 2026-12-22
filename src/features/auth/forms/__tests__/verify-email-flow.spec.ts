import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";

import {
  COPY_KEYS,
  resendAcknowledgementSnapshot,
  resolveCooldown,
  resolveCopy,
  verifyAcknowledgementSnapshot,
} from "@/features/auth/copy/verify-email-copy";
import {
  isEnumerationSafe,
  mapResendVerificationError,
  mapVerifyEmailError,
} from "@/features/auth/errors/verify-email-error-mapper";
import {
  RESEND_COOLDOWN_MS,
  submitResendVerification,
} from "@/features/auth/forms/resend-verification-submit";
import { verifyEmailOtpSchema } from "@/features/auth/forms/schemas/verify-email.schema";
import {
  isWellFormedOtp,
  submitVerifyEmail,
} from "@/features/auth/forms/verify-email-submit";

describe("verify-email OTP validation & submission", () => {
  it("accepts 6-digit numeric OTPs and preserves leading zeros", () => {
    expect(isWellFormedOtp("004219")).toBe(true);
    expect(isWellFormedOtp("000000")).toBe(true);
    expect(isWellFormedOtp("12345")).toBe(false);
    expect(isWellFormedOtp("1234567")).toBe(false);
    expect(isWellFormedOtp("12a456")).toBe(false);

    const parsed = verifyEmailOtpSchema.safeParse({
      email: "alice@example.com",
      otp: "004219",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.otp).toBe("004219");
    }
  });

  it("submits email and 6-digit OTP preserving leading zeros", async () => {
    const verifyEmail = vi.fn(async () => ({ message: "ok" }));
    const res = await submitVerifyEmail(
      { email: " alice@example.com ", otp: "004219" },
      { verifyEmail },
    );

    expect(res).toEqual({ kind: "done" });
    expect(verifyEmail).toHaveBeenCalledWith({
      email: "alice@example.com",
      otp: "004219",
    });
  });

  it("maps AUTH_INVALID_OTP, AUTH_OTP_EXPIRED, AUTH_OTP_MAX_ATTEMPTS, 429, and 500 accurately", () => {
    expect(
      mapVerifyEmailError(
        ApiError.fromInput({ status: 400, code: "AUTH_INVALID_OTP", message: "Invalid" }),
      ),
    ).toEqual({
      kind: "invalid_otp",
    });
    expect(
      mapVerifyEmailError(
        ApiError.fromInput({ status: 400, code: "AUTH_OTP_EXPIRED", message: "Expired" }),
      ),
    ).toEqual({
      kind: "expired_otp",
    });
    expect(
      mapVerifyEmailError(
        ApiError.fromInput({ status: 400, code: "AUTH_OTP_MAX_ATTEMPTS", message: "Max" }),
      ),
    ).toEqual({
      kind: "max_attempts",
    });
    expect(
      mapVerifyEmailError(
        ApiError.fromInput({ status: 429, code: "AUTH_RATE_LIMITED", message: "Rate" }),
      ),
    ).toEqual({
      kind: "rate_limited",
    });
    expect(
      mapVerifyEmailError(
        ApiError.fromInput({ status: 500, code: "INTERNAL", message: "Server" }),
      ),
    ).toEqual({
      kind: "server",
    });
  });

  it("starts a 60s cooldown after resend and maps 429 to rate_limited", async () => {
    const resendOk = vi.fn(async () => ({ message: "ok" }));
    const okResult = await submitResendVerification(
      { email: "alice@example.com" },
      { resendVerificationEmail: resendOk },
    );
    expect(okResult).toEqual({ kind: "cooldown", cooldownMs: RESEND_COOLDOWN_MS });

    expect(
      mapResendVerificationError(
        ApiError.fromInput({ status: 429, code: "AUTH_RATE_LIMITED", message: "Rate" }),
      ),
    ).toEqual({ kind: "rate_limited" });
  });

  it("keeps anti-enumeration safe copy and formats cooldown seconds", () => {
    expect(isEnumerationSafe(resendAcknowledgementSnapshot())).toBe(true);
    expect(verifyAcknowledgementSnapshot()).toContain("verified");
    expect(resolveCopy(COPY_KEYS.verify.error.expired_otp)).toContain("expired");
    expect(resolveCopy(COPY_KEYS.verify.error.max_attempts)).toContain("attempts");
    expect(resolveCooldown(42)).toBe("You can request a new code in 42s.");
  });
});
