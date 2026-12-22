import { asApiErrorShape, containsEnumerationOracle } from "./auth-shapes";

export {
  asApiErrorShape,
  containsEnumerationOracle,
  ENUMERATION_PHRASES,
} from "./auth-shapes";

export type VerifyEmailErrorKind =
  | "invalid_otp"
  | "expired_otp"
  | "max_attempts"
  | "rate_limited"
  | "server";

export interface VerifyEmailErrorResult {
  kind: VerifyEmailErrorKind;
}

export function mapVerifyEmailError(err: unknown): VerifyEmailErrorResult {
  const shape = asApiErrorShape(err);
  if (!shape) {
    return { kind: "server" };
  }

  if (shape.status === 429 || shape.code === "AUTH_RATE_LIMITED") {
    return { kind: "rate_limited" };
  }

  if (shape.code === "AUTH_OTP_EXPIRED") {
    return { kind: "expired_otp" };
  }

  if (shape.code === "AUTH_OTP_MAX_ATTEMPTS") {
    return { kind: "max_attempts" };
  }

  if (
    shape.code === "AUTH_INVALID_OTP" ||
    shape.code === "AUTH_INVALID_TOKEN" ||
    shape.status === 400 ||
    shape.status === 404
  ) {
    return { kind: "invalid_otp" };
  }

  return { kind: "server" };
}

export type ResendVerificationErrorKind = "rate_limited" | "server";

export interface ResendVerificationErrorResult {
  kind: ResendVerificationErrorKind;
}

export function mapResendVerificationError(
  err: unknown,
): ResendVerificationErrorResult {
  const shape = asApiErrorShape(err);
  if (!shape) {
    return { kind: "server" };
  }

  if (shape.status === 429 || shape.code === "AUTH_RATE_LIMITED") {
    return { kind: "rate_limited" };
  }

  if (shape.isServerError || shape.status === 0) {
    return { kind: "server" };
  }

  return { kind: "server" };
}

export function isEnumerationSafe(message: string): boolean {
  return !containsEnumerationOracle(message);
}
