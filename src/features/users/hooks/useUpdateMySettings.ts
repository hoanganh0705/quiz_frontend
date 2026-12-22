"use client";

import { useCallback } from "react";

import { isApiError } from "@/lib/api";
import { broadcastProfileUpdated } from "@/lib/api/core/profile-broadcast-channel";
import { getUserCopy } from "@/lib/api/error-codes";
import { useOptimisticMutation } from "@/lib/api/useOptimisticMutation";
import { getQueryClient } from "@/providers/QueryProvider";

import { USERS_KEYS } from "@/features/users/query-keys";
import { updateMySettings } from "@/features/users/services/users.service";
import { useUserStore } from "@/features/users/store/user-store";

import { addTelemetryBreadcrumb } from "@/lib/observability/telemetry";

import type { UserControllerUpdateMeSettingsResult } from "@/features/users/services/users.service";
import type { UserMeResponseDto } from "@/features/users/types/user-backend";
import type { ApiError } from "@/lib/api";
import type { ProfileUpdateKind } from "@/lib/api/core/profile-broadcast-channel";
import type { UserCopyEntry } from "@/lib/api/error-codes";
import type { UpdateMeSettingsDto } from "@/lib/api/generated/schemas";
import type { OptimisticMutationResult } from "@/lib/api/useOptimisticMutation";

export interface UserCopyWithPasswordConfirm extends UserCopyEntry {
  needsPasswordConfirmation: true;
}

export interface UseUpdateMySettingsOptions {
  onSuccess?: () => void;
  onError?: (code: string) => void;
}

export interface UseUpdateMySettingsReturn {
  mutate: (
    payload: UpdateMeSettingsDto,
  ) => Promise<OptimisticMutationResult<UserControllerUpdateMeSettingsResult>>;
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  lastError: UserCopyEntry | UserCopyWithPasswordConfirm | null;
  lastApiError: ApiError | null;
  resetError: () => void;
}

function mergeUserSettings(
  existingSettings: UserMeResponseDto["settings"] | undefined,
  payload: UpdateMeSettingsDto,
): UserMeResponseDto["settings"] {
  const currentSettings = (existingSettings ?? {}) as Record<string, unknown>;
  const nextSettings: Record<string, unknown> = {
    ...currentSettings,
  };

  if (payload.preferences) {
    const existingPrefs = (
      typeof currentSettings.preferences === "object" &&
      currentSettings.preferences !== null
        ? currentSettings.preferences
        : {}
    ) as Record<string, unknown>;
    nextSettings.preferences = {
      ...existingPrefs,
      ...payload.preferences,
    };
    Object.assign(nextSettings, payload.preferences);
  }

  if (payload.privacy) {
    const existingPrivacy = (
      typeof currentSettings.privacy === "object" &&
      currentSettings.privacy !== null
        ? currentSettings.privacy
        : {}
    ) as Record<string, unknown>;
    nextSettings.privacy = {
      ...existingPrivacy,
      ...payload.privacy,
    };
  }

  return nextSettings as UserMeResponseDto["settings"];
}

export function useUpdateMySettings(
  options: UseUpdateMySettingsOptions = {},
): UseUpdateMySettingsReturn {
  const { onSuccess, onError } = options;

  const storeUser = useUserStore((s) => s.user);
  const setUser = useUserStore((s) => s.setUser);

  const { mutate, lastResult, reset } = useOptimisticMutation();

  const mutateSettings = useCallback(
    async (payload: UpdateMeSettingsDto) => {
      const userId = storeUser?.userId;
      const snapshot = storeUser ?? undefined;
      const startMs = Date.now();

      const result = await mutate({
        key: ["user-settings", userId ?? "anonymous"],
        optimisticData: (current: UserMeResponseDto | undefined) => {
          const base = current ?? snapshot;
          if (!base) return undefined;

          return {
            ...base,
            settings: mergeUserSettings(base.settings, payload),
            updatedAt: new Date().toISOString(),
          };
        },
        run: async () => updateMySettings(payload),
        onSuccess: () => {
          if (storeUser) {
            setUser({
              ...storeUser,
              settings: mergeUserSettings(storeUser.settings, payload),
              updatedAt: new Date().toISOString(),
            });
          }

          const qc = getQueryClient();
          void qc.invalidateQueries({ queryKey: USERS_KEYS.me() });
          void qc.invalidateQueries({ queryKey: USERS_KEYS.myProfileBundle() });

          if (userId) {
            broadcastProfileUpdated({
              userId,
              kind: "settings" satisfies ProfileUpdateKind,
            });
          }
          onSuccess?.();
        },
        onError: (apiError: ApiError | unknown) => {
          const code = isApiError(apiError) ? apiError.code : "GLOBAL_UNKNOWN";
          onError?.(code);
        },
        broadcasts: undefined,
      });

      addTelemetryBreadcrumb(
        result.status === "reverted" ? "error" : "user-action",
        "Update user settings",
        {
          status: result.status,
          durationMs: Date.now() - startMs,
          ...(result.status === "reverted" && isApiError(result.apiError)
            ? { code: result.apiError.code }
            : {}),
        },
        { categoryPrefix: "users.settings" },
      );

      return result;
    },
    [mutate, storeUser, setUser, onSuccess, onError],
  );

  const isPending = lastResult !== null && lastResult.status === "pending";
  const isSuccess = lastResult !== null && lastResult.status === "success";
  const isError = lastResult !== null && lastResult.status === "reverted";

  const lastApiError: ApiError | null =
    isError && isApiError(lastResult.apiError)
      ? (lastResult.apiError as ApiError)
      : null;

  const lastError: UserCopyEntry | UserCopyWithPasswordConfirm | null =
    lastApiError !== null
      ? (() => {
          const copy = getUserCopy(lastApiError.code);
          if (lastApiError.code === "AUTH_INVALID_CURRENT_PASSWORD") {
            return {
              ...copy,
              needsPasswordConfirmation: true,
            } as UserCopyWithPasswordConfirm;
          }
          return copy;
        })()
      : null;

  const resetError = useCallback(() => {
    reset();
  }, [reset]);

  return {
    mutate: mutateSettings,
    isPending,
    isSuccess,
    isError,
    lastError,
    lastApiError,
    resetError,
  };
}
