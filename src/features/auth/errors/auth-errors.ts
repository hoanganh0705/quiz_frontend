import type { ErrorCode } from "@/lib/api/error-codes";

// ---------------------------------------------------------------------------
// Error Codes & Recoverable Statuses
// ---------------------------------------------------------------------------

export const AUTH_INVALID_CURRENT_PASSWORD = "AUTH_INVALID_CURRENT_PASSWORD" as const satisfies ErrorCode;
export const AUTH_PASSWORD_REUSE = "AUTH_PASSWORD_REUSE" as const satisfies ErrorCode;
export const AUTH_DELETION_FAILED = "AUTH_DELETION_FAILED" as const satisfies ErrorCode;
export const AUTH_SESSION_NOT_FOUND = "AUTH_SESSION_NOT_FOUND" as const satisfies ErrorCode;
export const AUTH_INVALID_TOKEN = "AUTH_INVALID_TOKEN" as const satisfies ErrorCode;
export const AUTH_RESOURCE_CONFLICT = "AUTH_RESOURCE_CONFLICT" as const satisfies ErrorCode;
export const GLOBAL_VALIDATION_FAILED = "GLOBAL_VALIDATION_FAILED" as const satisfies ErrorCode;
export const USER_NOT_FOUND = "USER_NOT_FOUND" as const satisfies ErrorCode;

export function isUserNotFoundError(code: string): code is typeof USER_NOT_FOUND {
  return code === USER_NOT_FOUND;
}

export const AUTH_OAUTH_INVALID_TOKEN = "AUTH_OAUTH_INVALID_TOKEN" as const satisfies ErrorCode;
export const AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS = "AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS" as const satisfies ErrorCode;
export const AUTH_OAUTH_LINKING_REQUIRED = "AUTH_OAUTH_LINKING_REQUIRED" as const satisfies ErrorCode;

export type GoogleOAuthErrorCode = Extract<
  ErrorCode,
  typeof AUTH_OAUTH_INVALID_TOKEN | typeof AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS | typeof AUTH_OAUTH_LINKING_REQUIRED
>;

export const GOOGLE_OAUTH_ERROR_CODES = Object.freeze([
  AUTH_OAUTH_INVALID_TOKEN,
  AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS,
  AUTH_OAUTH_LINKING_REQUIRED,
] as const);

export const AUTH_RECOVERABLE_STATUSES: ReadonlyArray<number> = Object.freeze([
  0, 429, 500, 501, 502, 503, 504, 505, 506, 507, 508, 510, 511,
]);

export const DELETION_RECOVERYABLE_STATUSES = AUTH_RECOVERABLE_STATUSES;
export const PASSWORD_RECOVERYABLE_STATUSES = AUTH_RECOVERABLE_STATUSES;
export const SESSION_RECOVERYABLE_STATUSES = AUTH_RECOVERABLE_STATUSES;

export type RecoveryErrorCode = "AUTH_INVALID_TOKEN" | "GLOBAL_VALIDATION_FAILED" | "GLOBAL_RATE_LIMITED";

export const RECOVERY_ERROR_CODES: ReadonlyArray<string> = Object.freeze([
  "AUTH_INVALID_TOKEN",
  "GLOBAL_VALIDATION_FAILED",
  "GLOBAL_RATE_LIMITED",
]);

export const _RECOVERY_ERROR_CODES_REFERENCE = RECOVERY_ERROR_CODES;

// ---------------------------------------------------------------------------
// Shared API Error Shape & Anti-Enumeration Helpers
// ---------------------------------------------------------------------------

export interface ApiErrorShape {
  code: string;
  status: number;
  isValidationError: boolean;
  isServerError: boolean;
  validationMessages: string[];
}

export function asApiErrorShape(err: unknown): ApiErrorShape | null {
  if (!err || typeof err !== "object") return null;
  const obj = err as Partial<ApiErrorShape>;
  if (
    typeof obj.status !== "number" ||
    typeof obj.code !== "string" ||
    typeof obj.isValidationError !== "boolean" ||
    typeof obj.isServerError !== "boolean" ||
    !Array.isArray(obj.validationMessages)
  ) {
    return null;
  }
  return {
    code: obj.code,
    status: obj.status,
    isValidationError: obj.isValidationError,
    isServerError: obj.isServerError,
    validationMessages: obj.validationMessages,
  };
}

export const ENUMERATION_PHRASES: ReadonlyArray<string> = Object.freeze([
  "already",
  "duplicate",
  "exists",
  "taken",
  "in use",
  "verified",
  "invalid token",
  "expired token",
  "success",
  "account created",
]);

export function containsEnumerationOracle(message: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return ENUMERATION_PHRASES.some((phrase) => lower.includes(phrase));
}

export function isEnumerationSafe(message: string): boolean {
  return !containsEnumerationOracle(message);
}

// ---------------------------------------------------------------------------
// Login & Logout
// ---------------------------------------------------------------------------

export type LoginErrorKind = "invalid_credentials" | "rate_limited" | "validation" | "server";
export interface LoginErrorResult {
  kind: LoginErrorKind;
}

const VERIFY_RELATED_PHRASES: ReadonlyArray<string> = Object.freeze(["verify", "verified", "verification"]);

export function mapLoginError(err: unknown): LoginErrorResult {
  const shape = asApiErrorShape(err);
  if (!shape) return { kind: "server" };
  if (shape.status === 429) return { kind: "rate_limited" };
  if (shape.status === 400 && shape.code === GLOBAL_VALIDATION_FAILED) return { kind: "validation" };
  if (shape.status === 401) {
    const isVerifyRelated = shape.validationMessages.some((m) =>
      VERIFY_RELATED_PHRASES.some((phrase) => m.toLowerCase().includes(phrase)),
    );
    if (shape.code === "AUTH_INVALID_CREDENTIALS" || isVerifyRelated) {
      return { kind: "invalid_credentials" };
    }
    return { kind: "server" };
  }
  return { kind: "server" };
}

export type LogoutErrorKind = "ok" | "server";
export interface LogoutErrorResult {
  kind: LogoutErrorKind;
}

export function mapLogoutError(err: unknown): LogoutErrorResult {
  if (err === null || err === undefined) return { kind: "ok" };
  return { kind: "server" };
}

// ---------------------------------------------------------------------------
// Google OAuth
// ---------------------------------------------------------------------------

export type GoogleLoginErrorKind = "invalid_token" | "account_conflict" | "linking_required" | "retryable";
export interface GoogleLoginErrorResult {
  kind: GoogleLoginErrorKind;
}

export function mapGoogleLoginError(err: unknown): GoogleLoginErrorResult {
  const shape = asApiErrorShape(err);
  if (!shape) return { kind: "retryable" };
  if (shape.code === AUTH_OAUTH_INVALID_TOKEN) return { kind: "invalid_token" };
  if (shape.code === AUTH_OAUTH_ACCOUNT_ALREADY_EXISTS) return { kind: "account_conflict" };
  if (shape.code === AUTH_OAUTH_LINKING_REQUIRED) return { kind: "linking_required" };
  return { kind: "retryable" };
}

// ---------------------------------------------------------------------------
// Password Recovery (Forgot & Reset)
// ---------------------------------------------------------------------------

export type ForgotPasswordErrorKind = "acknowledgement" | "rate_limited" | "server";
export interface ForgotPasswordErrorResult {
  kind: ForgotPasswordErrorKind;
}

export function mapForgotPasswordError(err: unknown): ForgotPasswordErrorResult {
  const shape = asApiErrorShape(err);
  if (shape?.status === 429) return { kind: "rate_limited" };
  return { kind: "acknowledgement" };
}

export type ResetPasswordErrorKind = "success" | "invalid_link" | "validation" | "rate_limited" | "server";
export interface ResetPasswordErrorResult {
  kind: ResetPasswordErrorKind;
}

export function mapResetPasswordError(err: unknown): ResetPasswordErrorResult {
  const shape = asApiErrorShape(err);
  if (!shape) return { kind: "server" };
  if (shape.code === AUTH_INVALID_TOKEN) return { kind: "invalid_link" };
  if (shape.status === 400 && shape.code === GLOBAL_VALIDATION_FAILED) return { kind: "validation" };
  if (shape.status === 429) return { kind: "rate_limited" };
  return { kind: "server" };
}

// ---------------------------------------------------------------------------
// Registration & Availability
// ---------------------------------------------------------------------------

export type AvailabilityStatus =
  | "idle"
  | "checking"
  | "available"
  | "unavailable"
  | "rate_limited"
  | "server"
  | "silent";

export type RegisterErrorKind = "validation" | "rate_limited" | "server" | "forbidden";
export type RegisterFieldKey = "username" | "email" | "password";
export type RegisterFieldErrors = Partial<Record<RegisterFieldKey, string>>;

export function mapAvailabilityError(err: unknown): AvailabilityStatus {
  const shape = asApiErrorShape(err);
  if (!shape || shape.isValidationError) return "server";
  if (shape.status === 429) return "rate_limited";
  return "server";
}

export function mapRegisterError(err: unknown): {
  kind: RegisterErrorKind;
  fieldErrors?: RegisterFieldErrors;
  globalMessage?: string;
} {
  const shape = asApiErrorShape(err);
  if (!shape) return { kind: "server" };
  if (shape.isValidationError || shape.status === 422) {
    return { kind: "validation", fieldErrors: sanitizeFieldErrors(err) };
  }
  if (shape.status === 429) return { kind: "rate_limited" };
  if (shape.status === 403) return { kind: "forbidden" };
  return { kind: "server" };
}

function sanitizeFieldErrors(err: unknown): RegisterFieldErrors {
  const allowed: RegisterFieldKey[] = ["username", "email", "password"];
  const out: RegisterFieldErrors = {};
  if (!err || typeof err !== "object") return out;

  const candidate = err as {
    data?: { extensions?: { validationErrors?: Array<{ field: string; message: string }> } };
    validationMessages?: string[];
  };

  const extensionErrors = candidate.data?.extensions?.validationErrors;
  if (Array.isArray(extensionErrors) && extensionErrors.length > 0) {
    for (const entry of extensionErrors) {
      const field = entry.field as RegisterFieldKey;
      if (!allowed.includes(field) || containsEnumerationOracle(entry.message)) continue;
      out[field] = entry.message;
    }
    return out;
  }

  const legacy = candidate.validationMessages ?? [];
  if (legacy.length === 0 || legacy.some(containsEnumerationOracle)) return out;
  out.password = legacy[0];
  return out;
}

// ---------------------------------------------------------------------------
// Email Verification & Resend
// ---------------------------------------------------------------------------

export type VerifyEmailErrorKind = "invalid_otp" | "expired_otp" | "max_attempts" | "rate_limited" | "server";
export interface VerifyEmailErrorResult {
  kind: VerifyEmailErrorKind;
}

export function mapVerifyEmailError(err: unknown): VerifyEmailErrorResult {
  const shape = asApiErrorShape(err);
  if (!shape) return { kind: "server" };
  if (shape.status === 429 || shape.code === "AUTH_RATE_LIMITED") return { kind: "rate_limited" };
  if (shape.code === "AUTH_OTP_EXPIRED") return { kind: "expired_otp" };
  if (shape.code === "AUTH_OTP_MAX_ATTEMPTS") return { kind: "max_attempts" };
  if (
    shape.code === "AUTH_INVALID_OTP" ||
    shape.code === AUTH_INVALID_TOKEN ||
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

export function mapResendVerificationError(err: unknown): ResendVerificationErrorResult {
  const shape = asApiErrorShape(err);
  if (shape && (shape.status === 429 || shape.code === "AUTH_RATE_LIMITED")) {
    return { kind: "rate_limited" };
  }
  return { kind: "server" };
}

// ---------------------------------------------------------------------------
// Password Change / Verify
// ---------------------------------------------------------------------------

export type PasswordErrorClassification =
  | { kind: "invalid_current"; code: typeof AUTH_INVALID_CURRENT_PASSWORD; status: number }
  | { kind: "reuse"; code: typeof AUTH_PASSWORD_REUSE; status: number }
  | { kind: "validation"; code: typeof GLOBAL_VALIDATION_FAILED; status: number; validationMessages: string[] }
  | { kind: "auth_terminal"; code: typeof AUTH_INVALID_TOKEN; status: number }
  | { kind: "conflict"; code: typeof AUTH_RESOURCE_CONFLICT; status: number }
  | { kind: "retryable"; code: string; status: number };

export interface PasswordErrorInput {
  code: string;
  status: number;
  validationMessages?: string[];
}

export function mapPasswordError(error: PasswordErrorInput): PasswordErrorClassification {
  switch (error.code) {
    case AUTH_INVALID_CURRENT_PASSWORD:
      return { kind: "invalid_current", code: AUTH_INVALID_CURRENT_PASSWORD, status: error.status };
    case AUTH_PASSWORD_REUSE:
      return { kind: "reuse", code: AUTH_PASSWORD_REUSE, status: error.status };
    case GLOBAL_VALIDATION_FAILED:
      return {
        kind: "validation",
        code: GLOBAL_VALIDATION_FAILED,
        status: error.status,
        validationMessages: error.validationMessages ?? [],
      };
    case AUTH_INVALID_TOKEN:
      return { kind: "auth_terminal", code: AUTH_INVALID_TOKEN, status: error.status };
    case AUTH_RESOURCE_CONFLICT:
      return { kind: "conflict", code: AUTH_RESOURCE_CONFLICT, status: error.status };
    default:
      return { kind: "retryable", code: error.code, status: error.status };
  }
}

export const isInvalidCurrentPassword = (
  c: PasswordErrorClassification,
): c is Extract<PasswordErrorClassification, { kind: "invalid_current" }> => c.kind === "invalid_current";

export const isPasswordReuse = (
  c: PasswordErrorClassification,
): c is Extract<PasswordErrorClassification, { kind: "reuse" }> => c.kind === "reuse";

export const isPasswordValidation = (
  c: PasswordErrorClassification,
): c is Extract<PasswordErrorClassification, { kind: "validation" }> => c.kind === "validation";

export const isAuthTerminalPasswordError = (
  c: PasswordErrorClassification,
): c is Extract<PasswordErrorClassification, { kind: "auth_terminal" }> => c.kind === "auth_terminal";

export const isPasswordConflict = (
  c: PasswordErrorClassification,
): c is Extract<PasswordErrorClassification, { kind: "conflict" }> => c.kind === "conflict";

export const isPasswordErrorRetryable = (
  c: PasswordErrorClassification,
): c is Extract<PasswordErrorClassification, { kind: "retryable" }> => c.kind === "retryable";

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export type SessionErrorTarget = "self" | "other" | "list" | "revoke-others" | "dashboard" | "logout-all";

export type SessionErrorClassification =
  | { kind: "already_revoked"; code: typeof AUTH_SESSION_NOT_FOUND; status: number; target: SessionErrorTarget }
  | { kind: "current_revoked"; code: typeof AUTH_SESSION_NOT_FOUND; status: number; target: "self" }
  | { kind: "auth_terminal"; code: typeof AUTH_INVALID_TOKEN; status: number; target: SessionErrorTarget }
  | { kind: "conflict"; code: typeof AUTH_RESOURCE_CONFLICT; status: number; target: SessionErrorTarget }
  | { kind: "retryable"; code: string; status: number; target: SessionErrorTarget };

export interface SessionErrorInput {
  code: string;
  status: number;
  target: SessionErrorTarget;
}

export function mapSessionError(error: SessionErrorInput): SessionErrorClassification {
  if (error.code === AUTH_SESSION_NOT_FOUND) {
    return error.target === "self"
      ? { kind: "current_revoked", code: AUTH_SESSION_NOT_FOUND, status: error.status, target: "self" }
      : { kind: "already_revoked", code: AUTH_SESSION_NOT_FOUND, status: error.status, target: error.target };
  }
  if (error.code === AUTH_INVALID_TOKEN) {
    return { kind: "auth_terminal", code: AUTH_INVALID_TOKEN, status: error.status, target: error.target };
  }
  if (error.code === AUTH_RESOURCE_CONFLICT) {
    return { kind: "conflict", code: AUTH_RESOURCE_CONFLICT, status: error.status, target: error.target };
  }
  return { kind: "retryable", code: error.code, status: error.status, target: error.target };
}

export const isAlreadyRevoked = (
  c: SessionErrorClassification,
): c is Extract<SessionErrorClassification, { kind: "already_revoked" }> => c.kind === "already_revoked";

export const isCurrentRevoked = (
  c: SessionErrorClassification,
): c is Extract<SessionErrorClassification, { kind: "current_revoked" }> => c.kind === "current_revoked";

export const isAuthTerminalSessionError = (
  c: SessionErrorClassification,
): c is Extract<SessionErrorClassification, { kind: "auth_terminal" }> => c.kind === "auth_terminal";

export const isSessionErrorRetryable = (
  c: SessionErrorClassification,
): c is Extract<SessionErrorClassification, { kind: "retryable" }> => c.kind === "retryable";

export const isSessionConflict = (
  c: SessionErrorClassification,
): c is Extract<SessionErrorClassification, { kind: "conflict" }> => c.kind === "conflict";

// ---------------------------------------------------------------------------
// Account Deletion
// ---------------------------------------------------------------------------

export type DeletionErrorClassification =
  | { kind: "invalid_current"; code: typeof AUTH_INVALID_CURRENT_PASSWORD; status: number }
  | { kind: "conflict"; code: typeof AUTH_DELETION_FAILED | typeof AUTH_RESOURCE_CONFLICT; status: number }
  | { kind: "not_found"; code: typeof USER_NOT_FOUND; status: number }
  | { kind: "auth_terminal"; code: typeof AUTH_INVALID_TOKEN; status: number }
  | { kind: "validation"; code: typeof GLOBAL_VALIDATION_FAILED; status: number; validationMessages: string[] }
  | { kind: "uncertain"; code: string; status: number };

export interface DeletionErrorInput {
  code: string;
  status: number;
  validationMessages?: string[];
}

export function mapDeletionError(error: DeletionErrorInput): DeletionErrorClassification {
  switch (error.code) {
    case AUTH_INVALID_CURRENT_PASSWORD:
      return { kind: "invalid_current", code: AUTH_INVALID_CURRENT_PASSWORD, status: error.status };
    case AUTH_DELETION_FAILED:
      return { kind: "conflict", code: AUTH_DELETION_FAILED, status: error.status };
    case USER_NOT_FOUND:
      return { kind: "not_found", code: USER_NOT_FOUND, status: error.status };
    case GLOBAL_VALIDATION_FAILED:
      return {
        kind: "validation",
        code: GLOBAL_VALIDATION_FAILED,
        status: error.status,
        validationMessages: error.validationMessages ?? [],
      };
    case AUTH_INVALID_TOKEN:
      return { kind: "auth_terminal", code: AUTH_INVALID_TOKEN, status: error.status };
    case AUTH_RESOURCE_CONFLICT:
      return { kind: "conflict", code: AUTH_RESOURCE_CONFLICT, status: error.status };
    default:
      return { kind: "uncertain", code: error.code, status: error.status };
  }
}

export const isInvalidCurrentPasswordDeletion = (
  c: DeletionErrorClassification,
): c is Extract<DeletionErrorClassification, { kind: "invalid_current" }> => c.kind === "invalid_current";

export const isDeletionConflict = (
  c: DeletionErrorClassification,
): c is Extract<DeletionErrorClassification, { kind: "conflict" }> => c.kind === "conflict";

export const isDeletionNotFound = (
  c: DeletionErrorClassification,
): c is Extract<DeletionErrorClassification, { kind: "not_found" }> => c.kind === "not_found";

export const isAuthTerminalDeletionError = (
  c: DeletionErrorClassification,
): c is Extract<DeletionErrorClassification, { kind: "auth_terminal" }> => c.kind === "auth_terminal";

export const isDeletionValidation = (
  c: DeletionErrorClassification,
): c is Extract<DeletionErrorClassification, { kind: "validation" }> => c.kind === "validation";

export const isDeletionUncertain = (
  c: DeletionErrorClassification,
): c is Extract<DeletionErrorClassification, { kind: "uncertain" }> => c.kind === "uncertain";
