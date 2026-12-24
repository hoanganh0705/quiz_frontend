import { createElement } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/core/ApiError";
import {
  clearAuthToken,
  getAuthToken,
  subscribeToAuthChanges,
} from "@/lib/auth/auth-cookies";
import { clearVerificationFlags } from "@/lib/auth/verification-flag";

import {
  AUTH_INVALID_CURRENT_PASSWORD,
  AUTH_PASSWORD_REUSE,
  AUTH_SESSION_NOT_FOUND,
  GLOBAL_VALIDATION_FAILED,
  USER_NOT_FOUND,
} from "@/features/auth/errors/auth-errors";
import { useChangePassword } from "@/features/auth/hooks/use-change-password";
import {
  DELETION_INTENT_TOKEN,
  useDeleteAccount,
} from "@/features/auth/hooks/use-delete-account";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useRevokeSession } from "@/features/auth/hooks/use-revoke-session";
import { useUserStore } from "@/features/users/store/user-store";

import type { ReactNode } from "react";

import type {
  AccountSecurityDto,
  SessionListItemDto,
  SessionListResponseDto,
  UserMeResponseDto,
} from "@/lib/api";

import type { UseChangePasswordDeps } from "@/features/auth/hooks/use-change-password";
import type { UseDeleteAccountDeps } from "@/features/auth/hooks/use-delete-account";
import type { UseRevokeSessionDeps } from "@/features/auth/hooks/use-revoke-session";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("@/lib/auth/auth-cookies", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/auth/auth-cookies")>();
  return {
    ...actual,
    clearAuthToken: vi.fn(),
    getAuthToken: vi.fn(() => "mock-token"),
    subscribeToAuthChanges: vi.fn(() => () => undefined),
  };
});

vi.mock("@/lib/auth/verification-flag", () => ({
  clearVerificationFlags: vi.fn(),
}));

const mockedClearAuthToken = vi.mocked(clearAuthToken);
const mockedGetAuthToken = vi.mocked(getAuthToken);
const mockedSubscribeToAuthChanges = vi.mocked(subscribeToAuthChanges);
const mockedClearVerificationFlags = vi.mocked(clearVerificationFlags);

function createQueryWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  }

  return { queryClient, Wrapper };
}

function makeApiError(
  status: number,
  code: string,
  validationMessages?: string[],
): ApiError {
  return ApiError.fromInput({
    status,
    code,
    message: `Mock error ${code}`,
    validationMessages,
  });
}

const MOCK_DASHBOARD: AccountSecurityDto = {
  emailVerified: true,
  activeSessionCount: 1,
  lastSuccessfulLoginAt: "2026-12-01T10:00:00.000Z",
  lastPasswordChangeAt: "2026-12-20T03:00:00.000Z",
  passwordAgeDays: 0,
};

const MOCK_OTHER_SESSION: SessionListItemDto = {
  sessionId: "sess-other-1",
  deviceBrowser: "Firefox",
  deviceOs: "Linux",
  deviceType: "desktop",
  ipAddress: "198.51.100.20",
  lastActiveAt: "2026-12-19T12:00:00.000Z",
  isCurrentSession: false,
};

const MOCK_CURRENT_SESSION: SessionListItemDto = {
  sessionId: "sess-current-1",
  deviceBrowser: "Chrome",
  deviceOs: "Linux",
  deviceType: "desktop",
  ipAddress: "198.51.100.10",
  lastActiveAt: "2026-12-20T03:00:00.000Z",
  isCurrentSession: true,
};

const MOCK_SESSION_LIST: SessionListResponseDto = {
  sessions: [MOCK_CURRENT_SESSION],
};

const MOCK_USER: UserMeResponseDto = {
  userId: "00000000-0000-7000-8000-000000000001",
  username: "alice",
  email: "alice@example.com",
  displayName: "Alice",
  avatarUrl: null,
  bio: null,
  xpTotal: 1200,
  currentStreak: 3,
  longestStreak: 7,
  isVip: false,
  settings: {},
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

describe("Auth mutation hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetAuthToken.mockReturnValue("mock-token");
    mockedSubscribeToAuthChanges.mockReturnValue(() => undefined);
    useUserStore.getState().clearUser();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("useChangePassword", () => {
    function createDeps(
      overrides: Partial<UseChangePasswordDeps> = {},
    ): UseChangePasswordDeps {
      return {
        changePassword: vi
          .fn()
          .mockResolvedValue({ message: "Password updated successfully" }),
        revalidateAfterPasswordChange: vi.fn().mockResolvedValue({
          dashboard: MOCK_DASHBOARD,
          sessions: MOCK_SESSION_LIST,
        }),
        revalidateDashboard: vi.fn(),
        revalidateSessions: vi.fn(),
        ...overrides,
      };
    }

    it("succeeds, revalidates dashboard and sessions, and supports reset", async () => {
      const { Wrapper } = createQueryWrapper();
      const deps = createDeps();

      const { result } = renderHook(() => useChangePassword(deps), {
        wrapper: Wrapper,
      });

      expect(result.current.status).toBe("idle");
      expect(result.current.error).toBeNull();
      expect(result.current.result).toBeNull();

      await act(async () => {
        await result.current.change({
          currentPassword: "OldPassword!1",
          newPassword: "NewStrongPass!9",
          confirmPassword: "NewStrongPass!9",
        });
      });

      expect(deps.changePassword).toHaveBeenCalledWith({
        currentPassword: "OldPassword!1",
        newPassword: "NewStrongPass!9",
      });
      expect(deps.revalidateAfterPasswordChange).toHaveBeenCalledTimes(1);
      expect(deps.revalidateDashboard).toHaveBeenCalledWith(MOCK_DASHBOARD);
      expect(deps.revalidateSessions).toHaveBeenCalledWith(MOCK_SESSION_LIST);
      expect(result.current.status).toBe("success");
      expect(result.current.result).toEqual({
        message: "Password updated successfully",
      });
      expect(result.current.error).toBeNull();

      act(() => {
        result.current.reset();
      });

      expect(result.current.status).toBe("idle");
      expect(result.current.result).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it("stays in success state even if post-change revalidation throws", async () => {
      const { Wrapper } = createQueryWrapper();
      const deps = createDeps({
        revalidateAfterPasswordChange: vi
          .fn()
          .mockRejectedValue(new Error("Revalidation timeout")),
      });

      const { result } = renderHook(() => useChangePassword(deps), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await result.current.change({
          currentPassword: "OldPassword!1",
          newPassword: "NewStrongPass!9",
          confirmPassword: "NewStrongPass!9",
        });
      });

      expect(result.current.status).toBe("success");
      expect(result.current.error).toBeNull();
      expect(deps.revalidateDashboard).not.toHaveBeenCalled();
      expect(deps.revalidateSessions).not.toHaveBeenCalled();
    });

    it("rejects mismatched confirmation or weak password before calling the API", async () => {
      const { Wrapper } = createQueryWrapper();
      const deps = createDeps();

      const { result } = renderHook(() => useChangePassword(deps), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await result.current.change({
          currentPassword: "OldPassword!1",
          newPassword: "NewStrongPass!9",
          confirmPassword: "DifferentPass!9",
        });
      });

      expect(deps.changePassword).not.toHaveBeenCalled();
      expect(result.current.status).toBe("error");
      expect(result.current.error?.fieldErrors).toEqual({
        confirmPassword: "mismatch",
      });

      await act(async () => {
        await result.current.change({
          currentPassword: "OldPassword!1",
          newPassword: "short",
          confirmPassword: "short",
        });
      });

      expect(deps.changePassword).not.toHaveBeenCalled();
      expect(result.current.error?.fieldErrors).toEqual({
        newPassword: "tooShort",
      });
    });

    it("maps AUTH_INVALID_CURRENT_PASSWORD to invalid_current field error", async () => {
      const { Wrapper } = createQueryWrapper();
      const apiErr = makeApiError(400, AUTH_INVALID_CURRENT_PASSWORD);
      const deps = createDeps({
        changePassword: vi.fn().mockRejectedValue(apiErr),
      });

      const { result } = renderHook(() => useChangePassword(deps), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await result.current.change({
          currentPassword: "WrongPassword!1",
          newPassword: "NewStrongPass!9",
          confirmPassword: "NewStrongPass!9",
        });
      });

      expect(result.current.status).toBe("error");
      expect(result.current.error?.classification.kind).toBe("invalid_current");
      expect(result.current.error?.fieldErrors).toEqual({
        currentPassword: "invalidCurrent",
      });
      expect(result.current.error?.cause).toBe(apiErr);
      expect(deps.revalidateAfterPasswordChange).not.toHaveBeenCalled();
    });

    it("maps AUTH_PASSWORD_REUSE to reuse field error", async () => {
      const { Wrapper } = createQueryWrapper();
      const apiErr = makeApiError(400, AUTH_PASSWORD_REUSE);
      const deps = createDeps({
        changePassword: vi.fn().mockRejectedValue(apiErr),
      });

      const { result } = renderHook(() => useChangePassword(deps), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await result.current.change({
          currentPassword: "OldPassword!1",
          newPassword: "ReusedPass!9",
          confirmPassword: "ReusedPass!9",
        });
      });

      expect(result.current.status).toBe("error");
      expect(result.current.error?.classification.kind).toBe("reuse");
      expect(result.current.error?.fieldErrors).toEqual({
        newPassword: "reuse",
      });
    });

    it("maps 5xx server errors to retryable with empty fieldErrors", async () => {
      const { Wrapper } = createQueryWrapper();
      const apiErr = makeApiError(503, "GLOBAL_INTERNAL_ERROR");
      const deps = createDeps({
        changePassword: vi.fn().mockRejectedValue(apiErr),
      });

      const { result } = renderHook(() => useChangePassword(deps), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await result.current.change({
          currentPassword: "OldPassword!1",
          newPassword: "NewStrongPass!9",
          confirmPassword: "NewStrongPass!9",
        });
      });

      expect(result.current.status).toBe("error");
      expect(result.current.error?.classification.kind).toBe("retryable");
      expect(result.current.error?.classification.status).toBe(503);
      expect(result.current.error?.fieldErrors).toEqual({});
    });
  });

  describe("useDeleteAccount", () => {
    function createDeps(
      overrides: Partial<UseDeleteAccountDeps> = {},
    ): Required<UseDeleteAccountDeps> {
      return {
        deleteAccount: vi
          .fn()
          .mockResolvedValue({ message: "Account deleted" }),
        finalize: vi.fn().mockResolvedValue({ alreadyFinalized: false }),
        revalidateAccountExists: vi
          .fn()
          .mockResolvedValue({ kind: "ok", outcome: "still_exists" }),
        ...overrides,
      };
    }

    it("rejects empty password and mismatched confirmation token locally", async () => {
      const { Wrapper } = createQueryWrapper();
      const deps = createDeps();

      const { result } = renderHook(() => useDeleteAccount(deps), {
        wrapper: Wrapper,
      });

      let emptyOutcome: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        emptyOutcome = await result.current.submit("", DELETION_INTENT_TOKEN);
      });
      expect(emptyOutcome!).toEqual({
        kind: "rejected_local",
        reason: "empty_password",
      });

      let mismatchOutcome: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        mismatchOutcome = await result.current.submit("Secret!1", "delete");
      });
      expect(mismatchOutcome!).toEqual({
        kind: "rejected_local",
        reason: "intent_mismatch",
      });
      expect(deps.deleteAccount).not.toHaveBeenCalled();
      expect(deps.finalize).not.toHaveBeenCalled();
    });

    it("submits deletion, runs session cleanup finalize, transitions to completed, and dedupes retries", async () => {
      const { Wrapper } = createQueryWrapper();
      const deps = createDeps();

      const { result } = renderHook(() => useDeleteAccount(deps), {
        wrapper: Wrapper,
      });

      let outcome: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        outcome = await result.current.submit(
          "ValidPass!1",
          DELETION_INTENT_TOKEN,
        );
      });

      expect(outcome!).toEqual({ kind: "success", message: "Account deleted" });
      expect(deps.deleteAccount).toHaveBeenCalledWith({
        password: "ValidPass!1",
      });
      expect(deps.finalize).toHaveBeenCalledTimes(1);
      expect(result.current.state.kind).toBe("completed");
      if (result.current.state.kind === "completed") {
        expect(result.current.state.isFinalized).toBe(true);
      }

      let secondOutcome: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        secondOutcome = await result.current.submit(
          "ValidPass!1",
          DELETION_INTENT_TOKEN,
        );
      });

      expect(secondOutcome!).toEqual({ kind: "deduped" });
      expect(deps.deleteAccount).toHaveBeenCalledTimes(1);
    });

    it("handles AUTH_INVALID_CURRENT_PASSWORD without invoking finalize", async () => {
      const { Wrapper } = createQueryWrapper();
      const apiErr = makeApiError(400, AUTH_INVALID_CURRENT_PASSWORD);
      const deps = createDeps({
        deleteAccount: vi.fn().mockRejectedValue(apiErr),
      });

      const { result } = renderHook(() => useDeleteAccount(deps), {
        wrapper: Wrapper,
      });

      let outcome: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        outcome = await result.current.submit(
          "WrongPass!1",
          DELETION_INTENT_TOKEN,
        );
      });

      expect(outcome!).toEqual({ kind: "invalid_current", cause: apiErr });
      expect(result.current.state.kind).toBe("idle");
      expect(result.current.state.error?.classification.kind).toBe(
        "invalid_current",
      );
      expect(deps.finalize).not.toHaveBeenCalled();
    });

    it("treats USER_NOT_FOUND as already_deleted and still runs finalize cleanup", async () => {
      const { Wrapper } = createQueryWrapper();
      const apiErr = makeApiError(404, USER_NOT_FOUND);
      const deps = createDeps({
        deleteAccount: vi.fn().mockRejectedValue(apiErr),
      });

      const { result } = renderHook(() => useDeleteAccount(deps), {
        wrapper: Wrapper,
      });

      let outcome: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        outcome = await result.current.submit(
          "ValidPass!1",
          DELETION_INTENT_TOKEN,
        );
      });

      expect(outcome!).toEqual({ kind: "already_deleted", cause: apiErr });
      expect(deps.finalize).toHaveBeenCalledTimes(1);
      expect(result.current.state.kind).toBe("completed");
    });

    it("requires revalidation after uncertain 5xx error and finalizes when revalidation detects already_deleted", async () => {
      const { Wrapper } = createQueryWrapper();
      const apiErr = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
      const deps = createDeps({
        deleteAccount: vi.fn().mockRejectedValue(apiErr),
        revalidateAccountExists: vi
          .fn()
          .mockResolvedValue({ kind: "ok", outcome: "already_deleted" }),
      });

      const { result } = renderHook(() => useDeleteAccount(deps), {
        wrapper: Wrapper,
      });

      let firstOutcome: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        firstOutcome = await result.current.submit(
          "ValidPass!1",
          DELETION_INTENT_TOKEN,
        );
      });
      expect(firstOutcome!).toEqual({ kind: "uncertain", cause: apiErr });
      expect(result.current.state.kind).toBe("uncertain");

      let blockedRetry: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        blockedRetry = await result.current.submit(
          "ValidPass!1",
          DELETION_INTENT_TOKEN,
        );
      });
      expect(blockedRetry!).toEqual({
        kind: "rejected_local",
        reason: "requires_revalidation",
      });

      let revalidationOutcome: Awaited<
        ReturnType<typeof result.current.revalidate>
      >;
      await act(async () => {
        revalidationOutcome = await result.current.revalidate();
      });

      expect(revalidationOutcome!).toBe("already_deleted");
      expect(deps.finalize).toHaveBeenCalledTimes(1);
      expect(result.current.state.kind).toBe("completed");
    });

    it("returns validation messages on GLOBAL_VALIDATION_FAILED and resets form state", async () => {
      const { Wrapper } = createQueryWrapper();
      const apiErr = makeApiError(400, GLOBAL_VALIDATION_FAILED, [
        "password must be a string",
      ]);
      const deps = createDeps({
        deleteAccount: vi.fn().mockRejectedValue(apiErr),
      });

      const { result } = renderHook(() => useDeleteAccount(deps), {
        wrapper: Wrapper,
      });

      let outcome: Awaited<ReturnType<typeof result.current.submit>>;
      await act(async () => {
        outcome = await result.current.submit(
          "ValidPass!1",
          DELETION_INTENT_TOKEN,
        );
      });

      expect(outcome!).toEqual({
        kind: "validation",
        cause: apiErr,
        validationMessages: ["password must be a string"],
      });

      const setPassword = vi.fn();
      const setTypedConfirmation = vi.fn();
      act(() => {
        result.current.reset({ setPassword, setTypedConfirmation });
      });

      expect(setPassword).toHaveBeenCalledWith("");
      expect(setTypedConfirmation).toHaveBeenCalledWith("");
      expect(result.current.state.kind).toBe("idle");
      expect(result.current.state.error).toBeNull();
    });
  });

  describe("useRevokeSession", () => {
    function createSessionDeps(
      overrides: Partial<UseRevokeSessionDeps> = {},
    ): UseRevokeSessionDeps {
      return {
        revokeSession: vi
          .fn()
          .mockResolvedValue({ message: "Session revoked", revokedCount: 1 }),
        revokeCurrentSession: vi.fn().mockResolvedValue({
          kind: "success",
          data: { message: "Current session revoked", revokedCount: 1 },
        }),
        ...overrides,
      };
    }

    it("optimistically removes another session, calls revokeSession, and revalidates the cache", async () => {
      const { Wrapper } = createQueryWrapper();
      const deps = createSessionDeps();
      let sessions: SessionListItemDto[] = [
        MOCK_CURRENT_SESSION,
        MOCK_OTHER_SESSION,
      ];
      const mutate = vi.fn(
        (updater: (current: SessionListItemDto[]) => SessionListItemDto[]) => {
          sessions = updater(sessions);
        },
      );
      const revalidate = vi.fn().mockResolvedValue(undefined);

      const { result } = renderHook(
        () =>
          useRevokeSession({
            sessionId: MOCK_OTHER_SESSION.sessionId,
            isCurrentSession: false,
            session: MOCK_OTHER_SESSION,
            deps,
            listOps: { mutate, revalidate },
          }),
        { wrapper: Wrapper },
      );

      await act(async () => {
        await result.current.revoke();
      });

      expect(deps.revokeSession).toHaveBeenCalledWith(
        MOCK_OTHER_SESSION.sessionId,
      );
      expect(sessions).toEqual([MOCK_CURRENT_SESSION]);
      expect(revalidate).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe("success");
      expect(result.current.error).toBeNull();
      expect(mockPush).not.toHaveBeenCalled();
    });

    it("treats stale 404 AUTH_SESSION_NOT_FOUND as already_revoked and still revalidates to success", async () => {
      const { Wrapper } = createQueryWrapper();
      const notFoundErr = makeApiError(404, AUTH_SESSION_NOT_FOUND);
      const deps = createSessionDeps({
        revokeSession: vi.fn().mockRejectedValue(notFoundErr),
      });
      let sessions: SessionListItemDto[] = [
        MOCK_CURRENT_SESSION,
        MOCK_OTHER_SESSION,
      ];
      const mutate = vi.fn(
        (updater: (current: SessionListItemDto[]) => SessionListItemDto[]) => {
          sessions = updater(sessions);
        },
      );
      const revalidate = vi.fn().mockResolvedValue(undefined);

      const { result } = renderHook(
        () =>
          useRevokeSession({
            sessionId: MOCK_OTHER_SESSION.sessionId,
            isCurrentSession: false,
            session: MOCK_OTHER_SESSION,
            deps,
            listOps: { mutate, revalidate },
          }),
        { wrapper: Wrapper },
      );

      await act(async () => {
        await result.current.revoke();
      });

      expect(revalidate).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe("success");
      expect(result.current.error).toBeNull();
    });

    it("restores the optimistically removed session and reports retryable error on 500", async () => {
      const { Wrapper } = createQueryWrapper();
      const serverErr = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
      const deps = createSessionDeps({
        revokeSession: vi.fn().mockRejectedValue(serverErr),
      });
      let sessions: SessionListItemDto[] = [
        MOCK_CURRENT_SESSION,
        MOCK_OTHER_SESSION,
      ];
      const mutate = vi.fn(
        (updater: (current: SessionListItemDto[]) => SessionListItemDto[]) => {
          sessions = updater(sessions);
        },
      );
      const revalidate = vi.fn().mockResolvedValue(undefined);

      const { result } = renderHook(
        () =>
          useRevokeSession({
            sessionId: MOCK_OTHER_SESSION.sessionId,
            isCurrentSession: false,
            session: MOCK_OTHER_SESSION,
            deps,
            listOps: { mutate, revalidate },
          }),
        { wrapper: Wrapper },
      );

      await act(async () => {
        await result.current.revoke();
      });

      expect(sessions).toHaveLength(2);
      expect(sessions.some((s) => s.sessionId === MOCK_OTHER_SESSION.sessionId)).toBe(
        true,
      );
      expect(revalidate).not.toHaveBeenCalled();
      expect(result.current.status).toBe("error");
      expect(result.current.error?.classification.kind).toBe("retryable");
      expect(result.current.error?.cause).toBe(serverErr);
    });

    it("revokes the current session and redirects to /login on success", async () => {
      const { Wrapper } = createQueryWrapper();
      const deps = createSessionDeps();
      const mutate = vi.fn();
      const revalidate = vi.fn().mockResolvedValue(undefined);

      const { result } = renderHook(
        () =>
          useRevokeSession({
            sessionId: MOCK_CURRENT_SESSION.sessionId,
            isCurrentSession: true,
            session: MOCK_CURRENT_SESSION,
            deps,
            listOps: { mutate, revalidate },
          }),
        { wrapper: Wrapper },
      );

      await act(async () => {
        await result.current.revoke();
      });

      expect(deps.revokeCurrentSession).toHaveBeenCalledWith(
        MOCK_CURRENT_SESSION.sessionId,
      );
      expect(result.current.status).toBe("success");
      expect(mockPush).toHaveBeenCalledWith("/login");
    });

    it("redirects to /login when revoking current session returns AUTH_SESSION_NOT_FOUND", async () => {
      const { Wrapper } = createQueryWrapper();
      const notFoundErr = makeApiError(404, AUTH_SESSION_NOT_FOUND);
      const deps = createSessionDeps({
        revokeCurrentSession: vi.fn().mockResolvedValue({
          kind: "error",
          error: notFoundErr,
        }),
      });
      const mutate = vi.fn();
      const revalidate = vi.fn().mockResolvedValue(undefined);

      const { result } = renderHook(
        () =>
          useRevokeSession({
            sessionId: MOCK_CURRENT_SESSION.sessionId,
            isCurrentSession: true,
            session: MOCK_CURRENT_SESSION,
            deps,
            listOps: { mutate, revalidate },
          }),
        { wrapper: Wrapper },
      );

      await act(async () => {
        await result.current.revoke();
      });

      expect(result.current.status).toBe("error");
      expect(result.current.error?.classification.kind).toBe("current_revoked");
      expect(mockPush).toHaveBeenCalledWith("/login");
    });
  });

  describe("useLogout", () => {
    it("calls logout API, clears user store and auth cookies, sets success, and navigates home", async () => {
      const { Wrapper } = createQueryWrapper();
      useUserStore.getState().setUser(MOCK_USER);
      const logoutApi = vi
        .fn()
        .mockResolvedValue({ data: { message: "Logged out" } });

      const { result } = renderHook(() => useLogout({ logout: logoutApi }), {
        wrapper: Wrapper,
      });

      expect(result.current.state).toEqual({ status: "idle" });

      await act(async () => {
        await result.current.logout();
      });

      expect(logoutApi).toHaveBeenCalledTimes(1);
      expect(useUserStore.getState().user).toBeNull();
      expect(mockedClearAuthToken).toHaveBeenCalledTimes(1);
      expect(mockedClearVerificationFlags).toHaveBeenCalledTimes(1);
      expect(result.current.state).toEqual({ status: "success" });
      expect(mockPush).toHaveBeenCalledWith("/");

      act(() => {
        result.current.reset();
      });

      expect(result.current.state).toEqual({ status: "idle" });
    });

    it("still clears local user and auth session and navigates home when backend logout fails", async () => {
      const { Wrapper } = createQueryWrapper();
      useUserStore.getState().setUser(MOCK_USER);
      const logoutApi = vi
        .fn()
        .mockRejectedValue(makeApiError(500, "GLOBAL_INTERNAL_ERROR"));

      const { result } = renderHook(() => useLogout({ logout: logoutApi }), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await result.current.logout();
      });

      expect(logoutApi).toHaveBeenCalledTimes(1);
      expect(useUserStore.getState().user).toBeNull();
      expect(mockedClearAuthToken).toHaveBeenCalledTimes(1);
      expect(mockedClearVerificationFlags).toHaveBeenCalledTimes(1);
      expect(result.current.state).toEqual({
        status: "server_unconfirmed",
        errorKind: "server",
      });
      expect(mockPush).toHaveBeenCalledWith("/");
    });
  });
});
