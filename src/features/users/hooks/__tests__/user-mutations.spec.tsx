import { createElement } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/core/ApiError";
import { broadcastProfileUpdated } from "@/lib/api/core/profile-broadcast-channel";
import {
  authControllerLinkGoogleAccount,
  authControllerListOAuthAccounts,
  authControllerUnlinkGoogleAccount,
} from "@/lib/api/generated/hooks/auth/auth";
import { addTelemetryBreadcrumb } from "@/lib/observability/telemetry";
import { getQueryClient } from "@/providers/QueryProvider";

import {
  OAUTH_ACCOUNT_KEYS,
  useLinkGoogleAccount,
  useOAuthAccounts,
  useUnlinkGoogleAccount,
} from "@/features/users/hooks/useOAuthAccounts";
import { useUpdateMyProfile } from "@/features/users/hooks/useUpdateMyProfile";
import { useUpdateMySettings } from "@/features/users/hooks/useUpdateMySettings";
import { USERS_KEYS } from "@/features/users/query-keys";
import {
  updateMyProfile,
  updateMySettings,
} from "@/features/users/services/users.service";
import { useUserStore } from "@/features/users/store/user-store";

import type { ReactNode } from "react";
import type {
  UserControllerUpdateMeResult,
  UserControllerUpdateMeSettingsResult,
} from "@/features/users/services/users.service";
import type {
  OAuthLinkedAccountDto,
  UnlinkOAuthAccountResponseDto,
  UserMeResponseDto,
} from "@/lib/api/generated/schemas";

vi.mock("@/lib/api/generated/hooks/auth/auth", () => ({
  authControllerLinkGoogleAccount: vi.fn(),
  authControllerListOAuthAccounts: vi.fn(),
  authControllerUnlinkGoogleAccount: vi.fn(),
}));

vi.mock("@/lib/api/core/profile-broadcast-channel", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/lib/api/core/profile-broadcast-channel")
    >();
  return {
    ...actual,
    broadcastProfileUpdated: vi.fn(),
  };
});

vi.mock("@/lib/observability/telemetry", () => ({
  addTelemetryBreadcrumb: vi.fn(),
}));

vi.mock("@/providers/QueryProvider", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/providers/QueryProvider")>();
  return {
    ...actual,
    getQueryClient: vi.fn(),
  };
});

vi.mock("@/features/users/services/users.service", () => ({
  updateMyProfile: vi.fn(),
  updateMySettings: vi.fn(),
}));

const mockedListOAuthAccounts = vi.mocked(authControllerListOAuthAccounts);
const mockedLinkGoogleAccount = vi.mocked(authControllerLinkGoogleAccount);
const mockedUnlinkGoogleAccount = vi.mocked(authControllerUnlinkGoogleAccount);
const mockedBroadcastProfileUpdated = vi.mocked(broadcastProfileUpdated);
const mockedAddTelemetryBreadcrumb = vi.mocked(addTelemetryBreadcrumb);
const mockedGetQueryClient = vi.mocked(getQueryClient);
const mockedUpdateMyProfile = vi.mocked(updateMyProfile);
const mockedUpdateMySettings = vi.mocked(updateMySettings);

function createQueryWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  mockedGetQueryClient.mockReturnValue(queryClient);

  function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  }

  return { queryClient, Wrapper };
}

function makeApiError(status: number, code: string, message?: string): ApiError {
  return ApiError.fromInput({
    status,
    code,
    message: message ?? `Mock error ${code}`,
  });
}

const BASE_USER: UserMeResponseDto = {
  userId: "00000000-0000-7000-8000-000000000042",
  username: "quizmaster",
  email: "quizmaster@example.com",
  displayName: "Quiz Master",
  avatarUrl: null,
  bio: "Original bio",
  xpTotal: 2500,
  currentStreak: 5,
  longestStreak: 12,
  isVip: false,
  settings: {
    preferences: { theme: "dark", soundEnabled: true },
    privacy: { showStatistics: true },
  },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const LINKED_GOOGLE_ACCOUNT: OAuthLinkedAccountDto = {
  oauthAccountId: "oauth-google-1",
  provider: "google",
  providerUserId: "google-sub-12345",
  createdAt: "2026-12-10T08:00:00.000Z",
};

describe("User mutation hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUserStore.getState().clearUser();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("useUpdateMyProfile", () => {
    it("calls updateMyProfile, updates useUserStore, invalidates USERS_KEYS, and broadcasts update", async () => {
      const { queryClient, Wrapper } = createQueryWrapper();
      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
      useUserStore.getState().setUser(BASE_USER);

      const updatedUser: UserMeResponseDto = {
        ...BASE_USER,
        displayName: "Updated Master",
        bio: "New bio text",
        updatedAt: "2026-12-20T04:00:00.000Z",
      };
      mockedUpdateMyProfile.mockResolvedValue({
        data: updatedUser,
      } as unknown as UserControllerUpdateMeResult);

      const onSuccess = vi.fn();
      const { result } = renderHook(() => useUpdateMyProfile({ onSuccess }), {
        wrapper: Wrapper,
      });

      await act(async () => {
        const res = await result.current.mutate({
          displayName: "Updated Master",
          bio: "New bio text",
        });
        expect(res.status).toBe("success");
      });

      expect(mockedUpdateMyProfile).toHaveBeenCalledWith({
        displayName: "Updated Master",
        bio: "New bio text",
      });
      expect(useUserStore.getState().user).toEqual(updatedUser);
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: USERS_KEYS.me(),
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: USERS_KEYS.myProfileBundle(),
      });
      expect(mockedBroadcastProfileUpdated).toHaveBeenCalledWith({
        userId: BASE_USER.userId,
        kind: "me",
      });
      expect(onSuccess).toHaveBeenCalledWith(updatedUser);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.isError).toBe(false);
      expect(result.current.lastError).toBeNull();
      expect(mockedAddTelemetryBreadcrumb).toHaveBeenCalled();
    });

    it("handles ApiError by reverting optimistic state, exposing error copy, and supporting resetError", async () => {
      const { queryClient, Wrapper } = createQueryWrapper();
      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
      useUserStore.getState().setUser(BASE_USER);

      const apiErr = makeApiError(400, "GLOBAL_VALIDATION_FAILED", "Bio too long");
      mockedUpdateMyProfile.mockRejectedValue(apiErr);

      const onError = vi.fn();
      const { result } = renderHook(() => useUpdateMyProfile({ onError }), {
        wrapper: Wrapper,
      });

      await act(async () => {
        const res = await result.current.mutate({ bio: "x".repeat(600) });
        expect(res.status).toBe("reverted");
      });

      expect(useUserStore.getState().user).toEqual(BASE_USER);
      expect(invalidateSpy).not.toHaveBeenCalledWith({
        queryKey: USERS_KEYS.me(),
      });
      expect(onError).toHaveBeenCalledWith("GLOBAL_VALIDATION_FAILED");
      expect(result.current.isError).toBe(true);
      expect(result.current.isSuccess).toBe(false);
      expect(result.current.lastApiError).toBe(apiErr);
      expect(result.current.lastError).not.toBeNull();

      act(() => {
        result.current.resetError();
      });

      expect(result.current.isError).toBe(false);
      expect(result.current.lastApiError).toBeNull();
      expect(result.current.lastError).toBeNull();
    });

    it("maps non-ApiError rejections to GLOBAL_UNKNOWN in onError", async () => {
      const { Wrapper } = createQueryWrapper();
      useUserStore.getState().setUser(BASE_USER);
      mockedUpdateMyProfile.mockRejectedValue(new Error("Network offline"));

      const onError = vi.fn();
      const { result } = renderHook(() => useUpdateMyProfile({ onError }), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await result.current.mutate({ displayName: "Offline Edit" });
      });

      expect(onError).toHaveBeenCalledWith("GLOBAL_UNKNOWN");
      expect(result.current.isError).toBe(true);
      expect(result.current.lastApiError).toBeNull();
      expect(result.current.lastError).toBeNull();
    });
  });

  describe("useUpdateMySettings", () => {
    it("calls updateMySettings, merges settings into useUserStore, invalidates USERS_KEYS, and broadcasts", async () => {
      const { queryClient, Wrapper } = createQueryWrapper();
      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
      useUserStore.getState().setUser(BASE_USER);

      mockedUpdateMySettings.mockResolvedValue({
        data: { updated: true },
      } as unknown as UserControllerUpdateMeSettingsResult);

      const onSuccess = vi.fn();
      const { result } = renderHook(() => useUpdateMySettings({ onSuccess }), {
        wrapper: Wrapper,
      });

      await act(async () => {
        const res = await result.current.mutate({
          preferences: { theme: "light" },
          privacy: { showStatistics: false },
        });
        expect(res.status).toBe("success");
      });

      expect(mockedUpdateMySettings).toHaveBeenCalledWith({
        preferences: { theme: "light" },
        privacy: { showStatistics: false },
      });

      const stored = useUserStore.getState().user;
      expect(stored?.settings).toMatchObject({
        preferences: { theme: "light", soundEnabled: true },
        privacy: { showStatistics: false },
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: USERS_KEYS.me(),
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: USERS_KEYS.myProfileBundle(),
      });
      expect(mockedBroadcastProfileUpdated).toHaveBeenCalledWith({
        userId: BASE_USER.userId,
        kind: "settings",
      });
      expect(onSuccess).toHaveBeenCalledTimes(1);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.isError).toBe(false);
    });

    it("handles ApiError and sets needsPasswordConfirmation for AUTH_INVALID_CURRENT_PASSWORD", async () => {
      const { Wrapper } = createQueryWrapper();
      useUserStore.getState().setUser(BASE_USER);

      const apiErr = makeApiError(400, "AUTH_INVALID_CURRENT_PASSWORD");
      mockedUpdateMySettings.mockRejectedValue(apiErr);

      const onError = vi.fn();
      const { result } = renderHook(() => useUpdateMySettings({ onError }), {
        wrapper: Wrapper,
      });

      await act(async () => {
        const res = await result.current.mutate({
          privacy: { showStatistics: false },
        });
        expect(res.status).toBe("reverted");
      });

      expect(onError).toHaveBeenCalledWith("AUTH_INVALID_CURRENT_PASSWORD");
      expect(result.current.isError).toBe(true);
      expect(result.current.lastApiError).toBe(apiErr);
      expect(result.current.lastError).not.toBeNull();
      expect(
        result.current.lastError &&
          "needsPasswordConfirmation" in result.current.lastError
          ? result.current.lastError.needsPasswordConfirmation
          : false,
      ).toBe(true);

      act(() => {
        result.current.resetError();
      });

      expect(result.current.isError).toBe(false);
      expect(result.current.lastError).toBeNull();
    });

    it("handles generic 500 ApiError without marking needsPasswordConfirmation", async () => {
      const { Wrapper } = createQueryWrapper();
      useUserStore.getState().setUser(BASE_USER);

      const apiErr = makeApiError(500, "GLOBAL_INTERNAL_ERROR");
      mockedUpdateMySettings.mockRejectedValue(apiErr);

      const onError = vi.fn();
      const { result } = renderHook(() => useUpdateMySettings({ onError }), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await result.current.mutate({ preferences: { theme: "dark" } });
      });

      expect(onError).toHaveBeenCalledWith("GLOBAL_INTERNAL_ERROR");
      expect(result.current.isError).toBe(true);
      expect(
        result.current.lastError &&
          "needsPasswordConfirmation" in result.current.lastError,
      ).toBe(false);
    });
  });

  describe("OAuth account hooks (useOAuthAccounts, useLinkGoogleAccount, useUnlinkGoogleAccount)", () => {
    it("useOAuthAccounts fetches and unwraps linked OAuth accounts", async () => {
      const { Wrapper } = createQueryWrapper();
      mockedListOAuthAccounts.mockResolvedValue({
        data: { accounts: [LINKED_GOOGLE_ACCOUNT] },
      } as unknown as Awaited<ReturnType<typeof authControllerListOAuthAccounts>>);

      const { result } = renderHook(() => useOAuthAccounts(), {
        wrapper: Wrapper,
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockedListOAuthAccounts).toHaveBeenCalledTimes(1);
      expect(result.current.data).toEqual([LINKED_GOOGLE_ACCOUNT]);
    });

    it("useLinkGoogleAccount links Google account and invalidates OAUTH_ACCOUNT_KEYS.all", async () => {
      const { queryClient, Wrapper } = createQueryWrapper();
      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
      mockedLinkGoogleAccount.mockResolvedValue({
        data: LINKED_GOOGLE_ACCOUNT,
      } as unknown as Awaited<ReturnType<typeof authControllerLinkGoogleAccount>>);

      const { result } = renderHook(() => useLinkGoogleAccount(), {
        wrapper: Wrapper,
      });

      let linked: OAuthLinkedAccountDto | undefined;
      await act(async () => {
        linked = await result.current.mutateAsync({
          idToken: "google-id-token-abc",
        });
      });

      expect(mockedLinkGoogleAccount).toHaveBeenCalledWith({
        idToken: "google-id-token-abc",
      });
      expect(linked).toEqual(LINKED_GOOGLE_ACCOUNT);
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: OAUTH_ACCOUNT_KEYS.all,
      });
    });

    it("useLinkGoogleAccount surfaces API errors without invalidating cache", async () => {
      const { queryClient, Wrapper } = createQueryWrapper();
      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
      const conflictErr = makeApiError(
        409,
        "GLOBAL_CONFLICT",
        "Google account already linked",
      );
      mockedLinkGoogleAccount.mockRejectedValue(conflictErr);

      const { result } = renderHook(() => useLinkGoogleAccount(), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await expect(
          result.current.mutateAsync({ idToken: "duplicate-token" }),
        ).rejects.toThrow("Google account already linked");
      });

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.error).toBe(conflictErr);
      expect(invalidateSpy).not.toHaveBeenCalled();
    });

    it("useUnlinkGoogleAccount unlinks Google account and invalidates OAUTH_ACCOUNT_KEYS.all", async () => {
      const { queryClient, Wrapper } = createQueryWrapper();
      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
      const unlinkPayload: UnlinkOAuthAccountResponseDto = {
        provider: "google",
        unlinked: true,
        message: "Google account unlinked",
      };
      mockedUnlinkGoogleAccount.mockResolvedValue({
        data: unlinkPayload,
      } as unknown as Awaited<
        ReturnType<typeof authControllerUnlinkGoogleAccount>
      >);

      const { result } = renderHook(() => useUnlinkGoogleAccount(), {
        wrapper: Wrapper,
      });

      let response: UnlinkOAuthAccountResponseDto | undefined;
      await act(async () => {
        response = await result.current.mutateAsync();
      });

      expect(mockedUnlinkGoogleAccount).toHaveBeenCalledTimes(1);
      expect(response).toEqual(unlinkPayload);
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: OAUTH_ACCOUNT_KEYS.all,
      });
    });

    it("useUnlinkGoogleAccount surfaces API errors without invalidating cache", async () => {
      const { queryClient, Wrapper } = createQueryWrapper();
      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
      const badReqErr = makeApiError(
        400,
        "GLOBAL_BAD_REQUEST",
        "Cannot unlink only sign-in method",
      );
      mockedUnlinkGoogleAccount.mockRejectedValue(badReqErr);

      const { result } = renderHook(() => useUnlinkGoogleAccount(), {
        wrapper: Wrapper,
      });

      await act(async () => {
        await expect(result.current.mutateAsync()).rejects.toThrow(
          "Cannot unlink only sign-in method",
        );
      });

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.error).toBe(badReqErr);
      expect(invalidateSpy).not.toHaveBeenCalled();
    });
  });
});
