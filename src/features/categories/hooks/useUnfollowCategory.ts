"use client";

import { useCallback } from "react";

import { useOptimisticToggle } from "@/lib/api";
import { useCategoryControllerUnfollowCategory } from "@/lib/api/generated/hooks/categories/categories";
import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { CATEGORY_KEYS } from "@/features/categories/query-keys";

import type { OptimisticToggleError } from "@/lib/api";

export interface UseUnfollowCategoryResult {
  isPending: boolean;

  lastError: OptimisticToggleError | null;

  follow: () => Promise<void>;

  unfollow: () => Promise<void>;
}

const NOOP = async (): Promise<void> => {
  return;
};

export function useUnfollowCategory(
  id: string | null,
): UseUnfollowCategoryResult {
  const queryClient = useResolvedQueryClient();
  const { mutateAsync } = useCategoryControllerUnfollowCategory(
    undefined,
    queryClient,
  );
  const keysToInvalidate = id
    ? ([CATEGORY_KEYS.followed(), CATEGORY_KEYS.details()] as const)
    : [];

  const { status, lastError, toggle } = useOptimisticToggle({
    currentValue: true,
    toggle: id ? () => mutateAsync({ id }) : () => Promise.resolve(),
    keysToInvalidate,
  });

  const unfollow = useCallback(async (): Promise<void> => {
    if (id === null) {
      return NOOP();
    }
    await toggle();
  }, [id, toggle]);

  return {
    isPending: status === "pending",
    lastError,
    follow: NOOP,
    unfollow,
  };
}
