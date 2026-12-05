import { ApiError, isApiError } from "@/lib/api/core/ApiError";
import { getUserCopy, USER_COPY } from "@/lib/api/error-codes";
import { coerceToApiError } from "@/lib/api/error-coercion";

import type { ErrorCode } from "@/lib/api/error-codes";
import type { ToastContextValue } from "@/providers/ToastProvider";

export interface FormatErrorToastOptions {
  fallbackTitle?: string;
  fallbackBody?: string;
}

export interface FormattedErrorToast {
  title: string;
  body: string;
  variant: "error" | "warning";
  code: string;
  retryAfter: number | null;
}

const GENERIC_HTTP_MESSAGES = new Set([
  "",
  "error",
  "unknownerror",
  "unknown error",
  "bad request",
  "unauthorized",
  "forbidden",
  "not found",
  "conflict",
  "unprocessable entity",
  "too many requests",
  "internal server error",
  "service unavailable",
  "bad gateway",
  "gateway timeout",
  "request failed with status code 400",
  "request failed with status code 401",
  "request failed with status code 403",
  "request failed with status code 404",
  "request failed with status code 409",
  "request failed with status code 422",
  "request failed with status code 429",
  "request failed with status code 500",
  "request failed with status code 502",
  "request failed with status code 503",
  "request failed with status code 504",
]);

const NETWORK_ERROR_PATTERNS = [
  "network error",
  "failed to fetch",
  "load failed",
  "timeout",
  "econnrefused",
  "econnreset",
  "enotfound",
  "econnaborted",
];

function isInformativeMessage(message: string | undefined | null): boolean {
  if (!message) return false;
  const trimmed = message.trim();
  if (trimmed.length === 0) return false;
  return !GENERIC_HTTP_MESSAGES.has(trimmed.toLowerCase());
}

function isNetworkFailureMessage(message: string | undefined | null): boolean {
  if (!message) return false;
  const lower = message.trim().toLowerCase();
  return NETWORK_ERROR_PATTERNS.some((pattern) => lower.includes(pattern));
}

function isAxiosErrorLike(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  if (
    "isAxiosError" in value &&
    (value as { isAxiosError?: unknown }).isAxiosError === true
  ) {
    return true;
  }
  const response = (value as { response?: unknown }).response;
  return typeof response === "object" && response !== null;
}

function normalizeOptions(
  optionsOrTitle?: string | FormatErrorToastOptions,
): FormatErrorToastOptions {
  if (typeof optionsOrTitle === "string") {
    return { fallbackTitle: optionsOrTitle };
  }
  return optionsOrTitle ?? {};
}

export function formatErrorForToast(
  caught: unknown,
  optionsOrTitle?: string | FormatErrorToastOptions,
): FormattedErrorToast {
  const { fallbackTitle, fallbackBody } = normalizeOptions(optionsOrTitle);
  const defaultBody =
    fallbackBody ?? "Something went wrong. Please try again in a moment.";

  // Plain client-side Error (not an ApiError or Axios error)
  if (
    caught instanceof Error &&
    !isApiError(caught) &&
    !isAxiosErrorLike(caught)
  ) {
    if (isNetworkFailureMessage(caught.message)) {
      return {
        title: fallbackTitle ?? "Connection problem",
        body: "We couldn't reach the server. Check your internet connection and try again.",
        variant: "error",
        code: "NETWORK_ERROR",
        retryAfter: null,
      };
    }

    return {
      title: fallbackTitle ?? "Something went wrong",
      body: isInformativeMessage(caught.message)
        ? caught.message.trim()
        : defaultBody,
      variant: "error",
      code: "CLIENT_ERROR",
      retryAfter: null,
    };
  }

  const apiError: ApiError = coerceToApiError(caught);
  const code = apiError.code;
  const status = apiError.status;
  const detail = apiError.detail?.trim() ?? "";
  const retryAfter = apiError.retryAfter;
  const hasKnownCopy = typeof code === "string" && code in USER_COPY;
  const userCopy = getUserCopy(code);

  // Network / offline (no HTTP status)
  if (
    status === 0 &&
    (isNetworkFailureMessage(detail) ||
      isNetworkFailureMessage(apiError.message))
  ) {
    return {
      title: fallbackTitle ?? "Connection problem",
      body: "We couldn't reach the server. Check your internet connection and try again.",
      variant: "error",
      code: "NETWORK_ERROR",
      retryAfter: null,
    };
  }

  // 429 Rate limited
  if (status === 429 || code === "GLOBAL_RATE_LIMITED") {
    const waitCopy =
      retryAfter !== null
        ? `Please wait ${retryAfter} second${retryAfter === 1 ? "" : "s"} and try again.`
        : "Please wait a moment and try again.";
    return {
      title: fallbackTitle ?? "Too many requests",
      body: `You're doing that too fast. ${waitCopy}`,
      variant: "warning",
      code,
      retryAfter,
    };
  }

  // 401 Unauthenticated
  if (status === 401) {
    return {
      title: fallbackTitle ?? "Session expired",
      body: "Please sign in again to continue.",
      variant: "error",
      code,
      retryAfter: null,
    };
  }

  // 5xx Server error — never expose raw server/DB internals
  if (status >= 500) {
    return {
      title: fallbackTitle ?? "Server error",
      body:
        hasKnownCopy && code !== "GLOBAL_INTERNAL_ERROR"
          ? userCopy.body
          : "Something went wrong on our side. Please try again in a moment.",
      variant: "error",
      code,
      retryAfter: null,
    };
  }

  // 403 Forbidden
  if (status === 403) {
    return {
      title: fallbackTitle ?? (hasKnownCopy ? userCopy.title : "Permission denied"),
      body: isInformativeMessage(detail)
        ? detail
        : hasKnownCopy
          ? userCopy.body
          : "You don't have permission to perform this action.",
      variant: "error",
      code,
      retryAfter: null,
    };
  }

  // 404 Not found
  if (status === 404) {
    return {
      title: fallbackTitle ?? (hasKnownCopy ? userCopy.title : "Not found"),
      body: isInformativeMessage(detail)
        ? detail
        : hasKnownCopy
          ? userCopy.body
          : "This item could not be found. It may have been moved or deleted.",
      variant: "error",
      code,
      retryAfter: null,
    };
  }

  // 400 / 422 Validation or 409 Conflict
  if (
    apiError.isValidationError ||
    status === 400 ||
    status === 409 ||
    status === 422
  ) {
    return {
      title:
        fallbackTitle ??
        (hasKnownCopy
          ? userCopy.title
          : status === 409
            ? "Action conflict"
            : "Invalid input"),
      body: isInformativeMessage(detail)
        ? detail
        : hasKnownCopy
          ? userCopy.body
          : defaultBody,
      variant: "error",
      code,
      retryAfter: null,
    };
  }

  // Known domain error code with curated copy
  if (hasKnownCopy) {
    const knownCopy = USER_COPY[code as ErrorCode];
    return {
      title: fallbackTitle ?? knownCopy.title,
      body: isInformativeMessage(detail) ? detail : knownCopy.body,
      variant: "error",
      code,
      retryAfter,
    };
  }

  // Fallback for unknown errors
  return {
    title: fallbackTitle ?? "Something went wrong",
    body: isInformativeMessage(detail) ? detail : defaultBody,
    variant: "error",
    code,
    retryAfter,
  };
}

export function pushErrorToast(
  toast: Pick<ToastContextValue, "push">,
  caught: unknown,
  optionsOrTitle?: string | FormatErrorToastOptions,
): string {
  const formatted = formatErrorForToast(caught, optionsOrTitle);
  return toast.push({
    title: formatted.title,
    body: formatted.body,
    variant: formatted.variant,
  });
}
