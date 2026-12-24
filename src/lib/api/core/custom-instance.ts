import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";

import { authControllerRefreshToken } from "@/lib/api/generated/hooks/auth/auth";
import {
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from "@/lib/auth/auth-cookies";
import {
  _isDeletionTerminalForTesting,
  clearDeletionTerminal,
  invokeRemoteAccountDeletedHandler,
  isDeletionTerminal,
  markDeletionTerminal,
} from "@/lib/auth/deletion-bridge";
import { isRefreshTerminalError } from "@/lib/auth/refresh-error-codes";
import { clearVerificationFlags } from "@/lib/auth/verification-flag";
import { getQueryClient } from "@/providers/QueryProvider";

import { env } from "@/shared/config/env";
import { logger } from "@/shared/log";

import { ApiError } from "./ApiError";
import {
  broadcastLoggedOut,
  broadcastTokenRefreshed,
  initAuthChannel,
  subscribeToAuthEvents,
  type AuthEvent,
} from "./broadcast-channel";
import {
  _resetCooldownForTesting,
  clearCooldown,
  isInCooldown,
  startCooldown,
} from "./refresh-cooldown";

const fromAxios = ApiError.fromAxios.bind(ApiError);



const API_BASE_URL = env.apiUrl;

const AUTH_PATHS = [
  "/auth/change-password",
  "/auth/login",
  "/auth/logout-all",
  "/auth/oauth/google",
  "/auth/register",
  "/auth/refresh-token",
  "/auth/resend-verification-email",
  "/auth/security/dashboard",

  "/auth/sessions",
  "/auth/verify-email",
  "/auth/verify-password",
];

type CustomConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let inFlightRefresh: Promise<string> | null = null;

let inFlightRefreshWaiters: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

export function cancelInFlightRefresh(): void {
  if (inFlightRefresh === null) return;

  const error = ApiError.fromInput({
    status: 401,
    code: "AUTH_REFRESH_CANCELLED",
    message: "Refresh cancelled: user logged out",
  });

  for (const waiter of inFlightRefreshWaiters) {
    waiter.reject(error);
  }
  inFlightRefreshWaiters = [];

  inFlightRefresh = null;
}

let lastLogoutTimestamp: number | null = null;

export function markLogout(reason: "local" | "remote" = "local"): void {
  lastLogoutTimestamp = Date.now();
  logger.info("auth.logout", "Logout recorded", {
    reason,
    at: lastLogoutTimestamp,
  });
}

export function clearLogoutMarker(): void {
  lastLogoutTimestamp = null;
}

export function _getLastLogoutTimestampForTesting(): number | null {
  return lastLogoutTimestamp;
}

export function _resetRefreshStateForTesting(): void {
  inFlightRefresh = null;
  inFlightRefreshWaiters = [];
  lastLogoutTimestamp = null;
  _resetCooldownForTesting();
}

export {
  _isDeletionTerminalForTesting,
  clearDeletionTerminal,
  isDeletionTerminal,
  markDeletionTerminal,
};

export const customInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

customInstance.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.params && typeof config.params === "object" && "signal" in config.params) {
    if (!config.signal && config.params.signal) {
      config.signal = config.params.signal as AbortSignal;
    }
    const sanitizedParams = { ...(config.params as Record<string, unknown>) };
    delete sanitizedParams.signal;
    config.params = sanitizedParams;
  }

  return config;
});

customInstance.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config as CustomConfig;
    const requestPath = originalRequest?.url;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(fromAxios(error));
    }

    if (isDeletionTerminal()) {
      const cancelled = ApiError.fromInput({
        status: 401,
        code: "AUTH_DELETION_TERMINAL",
        message: "Request rejected: account deletion terminal",
      });
      return Promise.reject(cancelled);
    }

    if (requestPath && AUTH_PATHS.some((path) => requestPath.includes(path))) {
      return Promise.reject(fromAxios(error));
    }

    if (originalRequest._retry) {
      clearAuthToken();
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      return Promise.reject(fromAxios(error));
    }

    if (isInCooldown()) {
      clearAuthToken();
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      return Promise.reject(fromAxios(error));
    }

    originalRequest._retry = true;

    const rawAuthHeader =
      originalRequest.headers?.Authorization ??
      originalRequest.headers?.authorization;
    const sentToken =
      typeof rawAuthHeader === "string" && rawAuthHeader.startsWith("Bearer ")
        ? rawAuthHeader.slice("Bearer ".length)
        : null;
    const latestToken = getAuthToken();

    if (
      latestToken !== null &&
      sentToken !== null &&
      latestToken !== sentToken
    ) {
      originalRequest.headers = originalRequest.headers ?? {};
      originalRequest.headers.Authorization = `Bearer ${latestToken}`;
      return customInstance(originalRequest);
    }

    try {
      const accessToken = await (inFlightRefresh ??= makeCancellableRefresh());

      clearCooldown();

      originalRequest.headers = originalRequest.headers ?? {};
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return customInstance(originalRequest);
    } catch (refreshError) {
      startCooldown();

      const apiError = refreshError as Partial<ApiError>;
      const errorCode = apiError.code ?? "";
      const errorStatus =
        typeof apiError.status === "number" ? apiError.status : 0;
      const isAuthRejected =
        isRefreshTerminalError(errorCode) ||
        errorStatus === 401 ||
        errorStatus === 403;

      if (!isAuthRejected && (errorStatus === 0 || errorStatus >= 500)) {
        logger.warn("auth.refresh", "Transient refresh failure", {
          errorCode,
          errorStatus,
        });
        return Promise.reject(refreshError);
      }

      if (isRefreshTerminalError(errorCode)) {
        logger.warn("auth.refresh", "Terminal refresh failure", {
          errorCode,
          action: "clearing-session",
        });
      }

      clearVerificationFlags();

      try {
        getQueryClient().clear();
      } catch {
        // ignore in non-browser or uninitialized environments
      }
      clearAuthToken();

      broadcastLoggedOut();

      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }

      return Promise.reject(refreshError);
    } finally {
      inFlightRefresh = null;
    }
  },
);

async function doRefresh(): Promise<string> {
  const response = await authControllerRefreshToken();

  const responseObj = response as unknown as {
    data?: { accessToken?: unknown };
    accessToken?: unknown;
  };
  const accessToken =
    responseObj?.data?.accessToken ?? responseObj?.accessToken;

  if (typeof accessToken !== "string" || accessToken.length === 0) {
    throw new Error("Refresh token response missing accessToken");
  }

  setAuthToken(accessToken);

  broadcastTokenRefreshed(accessToken);

  return accessToken;
}

export { doRefresh as refreshAccessToken };

function makeCancellableRefresh(): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    inFlightRefreshWaiters.push({ resolve, reject });

    doRefresh()
      .then((token) => {
        inFlightRefreshWaiters.forEach((w) => w.resolve(token));
        inFlightRefreshWaiters = [];
      })
      .catch((err) => {
        inFlightRefreshWaiters.forEach((w) => w.reject(err));
        inFlightRefreshWaiters = [];
      });
  });
}

if (typeof window !== "undefined") {
  initAuthChannel();

  subscribeToAuthEvents((event: AuthEvent) => {
    switch (event.type) {
      case "TOKEN_REFRESHED": {
        if (
          lastLogoutTimestamp !== null &&
          event.timestamp < lastLogoutTimestamp
        ) {
          logger.warn(
            "auth.refresh",
            "Ignoring late TOKEN_REFRESHED event after logout",
            {
              tokenTimestamp: event.timestamp,
              logoutAt: lastLogoutTimestamp,
            },
          );
          break;
        }

        setAuthToken(event.accessToken);
        break;
      }

      case "LOGGED_OUT": {
        cancelInFlightRefresh();

        markLogout("remote");

        clearVerificationFlags();

        try {
          getQueryClient().clear();
        } catch {
          // ignore in non-browser or uninitialized environments
        }

        clearAuthToken();
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        break;
      }

      case "LOGGED_IN": {
        clearLogoutMarker();

        clearDeletionTerminal();

        clearVerificationFlags();

        try {
          void getQueryClient().invalidateQueries();
        } catch {
          // ignore in non-browser or uninitialized environments
        }

        setAuthToken(event.accessToken);
        break;
      }

      case "ACCOUNT_DELETED": {
        invokeRemoteAccountDeletedHandler(event);
        break;
      }
    }
  });

  const handlePageHide = () => {
    cancelInFlightRefresh();

    clearCooldown();
  };

  window.addEventListener("pagehide", handlePageHide);
  window.addEventListener("beforeunload", handlePageHide);
}

export type { CustomConfig };

export const orvalCustomInstance = async <T>(
  config: AxiosRequestConfig,
): Promise<T> => {
  if (config.params && typeof config.params === "object" && "signal" in config.params) {
    if (!config.signal && config.params.signal) {
      config.signal = config.params.signal as AbortSignal;
    }
    const sanitizedParams = { ...(config.params as Record<string, unknown>) };
    delete sanitizedParams.signal;
    config.params = sanitizedParams;
  }
  const response = await customInstance.request<T>(config);
  return response.data;
};
