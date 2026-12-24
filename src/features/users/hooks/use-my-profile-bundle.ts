"use client";

import { useCallback } from "react";

import { userControllerGetMyProfileBundle } from "@/lib/api/generated/hooks/users/users";

import {
  useProfileBundleBase,
  type ProfileBundleResult,
} from "@/features/users/hooks/use-profile-bundle-base";
import { USERS_KEYS } from "@/features/users/query-keys";

export type UseMyProfileBundleResult = ProfileBundleResult;

export function useMyProfileBundle(): UseMyProfileBundleResult {
  const fetchEnvelope = useCallback(
    () => userControllerGetMyProfileBundle(),
    [],
  );

  return useProfileBundleBase({
    queryKey: USERS_KEYS.myProfileBundle(),
    enabled: true,
    label: "useMyProfileBundle",
    fetchEnvelope,
  });
}
