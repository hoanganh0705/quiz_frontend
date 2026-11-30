type CookieOptions = {
  days?: number;
  path?: string;
  sessionOnly?: boolean;
};

export type ClearAuthTokenFn = (path?: string) => void;

const DEFAULT_COOKIE_DAYS = 7;
const DEFAULT_PATH = "/";
const AUTH_STATE_EVENT = "auth-state-change";
const AUTH_TOKEN_NAME = "auth_token";
const REMEMBER_ME_STORAGE_KEY = "auth_remember_me";

export function isRememberMeActive(): boolean {
  if (typeof localStorage === "undefined") return false;
  try {
    return localStorage.getItem(REMEMBER_ME_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setRememberMeActive(active: boolean): void {
  if (typeof localStorage === "undefined") return;
  try {
    if (active) {
      localStorage.setItem(REMEMBER_ME_STORAGE_KEY, "true");
    } else {
      localStorage.removeItem(REMEMBER_ME_STORAGE_KEY);
    }
  } catch {
    // Fail silently
  }
}

const STORAGE_SYNC_TOKEN_REFRESHED = "auth_sync_TOKEN_REFRESHED";
const STORAGE_SYNC_LOGGED_OUT = "auth_sync_LOGGED_OUT";
const STORAGE_SYNC_LOGGED_IN = "auth_sync_LOGGED_IN";

function decodeBase64(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const remainder = normalized.length % 4;
  const padded =
    remainder === 0 ? normalized : normalized + "=".repeat(4 - remainder);

  if (typeof Buffer !== "undefined") {
    return Buffer.from(padded, "base64").toString("utf-8");
  }
  if (typeof atob === "function") {
    return atob(padded);
  }
  throw new Error("No base64 decoder available");
}

function notifyAuthStateChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(AUTH_STATE_EVENT));
}

function writeSyncPayload(key: string, payload: Record<string, unknown>) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Storage full or unavailable — fail silently
  }
}

export function getAuthTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const match = cookieHeader.match(
    new RegExp(`(?:^|;\\s*)${AUTH_TOKEN_NAME}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

function parseAuthTokenPayload(request: Request): { exp?: unknown } | null {
  const token = getAuthTokenFromRequest(request);
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const payloadPart = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const parsed = JSON.parse(decodeBase64(payloadPart)) as unknown;
    if (typeof parsed !== "object" || parsed === null) return null;
    return parsed as { exp?: unknown };
  } catch {
    return null;
  }
}

/**
 * Lightweight session-eligibility check for server-side route gating.
 *
 * This is NOT authentication. It only determines whether the request has
 * a structurally valid, non-expired token cookie. The backend remains
 * the authoritative verifier on every protected API call.
 *
 * Use this only for early UI eligibility decisions (e.g. redirecting
 * before rendering a protected layout). Never treat its return value
 * as proof that a user is authenticated or authorized.
 */
export function hasUsableSession(request: Request): boolean {
  const payload = parseAuthTokenPayload(request);
  if (!payload) return false;

  if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
    const expiryMs = payload.exp * 1000;
    if (Date.now() >= expiryMs) return false;
  }

  return true;
}

/**
 * Checks whether the request carries a structurally valid `auth_token` JWT,
 * even if its short-lived `exp` has passed. Used by protected route gates so
 * client-side `customInstance` can silently exchange the `HttpOnly`
 * `refreshToken` cookie on reload/navigation instead of prematurely kicking
 * idle users to `/login`.
 */
export function hasRefreshableSession(request: Request): boolean {
  return parseAuthTokenPayload(request) !== null;
}

export function getAuthToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${AUTH_TOKEN_NAME}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

export function setAuthToken(token: string, options: CookieOptions = {}) {
  if (typeof document === "undefined") return;

  const sessionOnly = options.sessionOnly ?? !isRememberMeActive();
  const path = options.path ?? DEFAULT_PATH;

  const isSecure = window.location.protocol === "https:";

  const cookieParts = [
    `${AUTH_TOKEN_NAME}=${encodeURIComponent(token)}`,
    `path=${path}`,
    "SameSite=Lax",
  ];

  if (!sessionOnly) {
    const days = options.days ?? DEFAULT_COOKIE_DAYS;
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    cookieParts.push(`expires=${expires}`);
  }

  if (isSecure) {
    cookieParts.push("Secure");
  }

  document.cookie = cookieParts.join("; ");

  writeSyncPayload(STORAGE_SYNC_TOKEN_REFRESHED, {
    type: "TOKEN_REFRESHED",
    timestamp: Date.now(),
    tabId: "cookie-sync",
  });

  notifyAuthStateChange();
}

export function clearAuthToken(path: string = DEFAULT_PATH) {
  if (typeof document === "undefined") return;

  setRememberMeActive(false);

  document.cookie = `${AUTH_TOKEN_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${path}`;

  writeSyncPayload(STORAGE_SYNC_LOGGED_OUT, {
    type: "LOGGED_OUT",
    timestamp: Date.now(),
    tabId: "cookie-sync",
  });

  notifyAuthStateChange();
}

export function subscribeToAuthChanges(listener: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener(AUTH_STATE_EVENT, listener);
  window.addEventListener("storage", listener);

  return () => {
    window.removeEventListener(AUTH_STATE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function writeLoginSync(userId: string): void {
  writeSyncPayload(STORAGE_SYNC_LOGGED_IN, {
    type: "LOGGED_IN",
    userId,
    timestamp: Date.now(),
    tabId: "cookie-sync",
  });
}
