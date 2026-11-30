"use client";

import { useCallback } from "react";

import { getUsers } from "@/lib/api";

import {
  useProfileBundleBase,
  type ProfileBundleResult,
} from "@/features/users/hooks/use-profile-bundle-base";
import { USERS_KEYS } from "@/features/users/query-keys";

export type UseUserProfileBundleResult = ProfileBundleResult;

export function useUserProfileBundle(
  userId: string | null,
): UseUserProfileBundleResult {
  const fetchEnvelope = useCallback(
    () => getUsers().userControllerGetUserProfileBundle(userId!),
    [userId],
  );

  return useProfileBundleBase({
    queryKey: userId
      ? USERS_KEYS.profileBundle(userId)
      : (["users", "__no_user__", "profile-bundle"] as const),
    enabled: userId !== null,
    label: "useUserProfileBundle",
    fetchEnvelope,
  });
}
