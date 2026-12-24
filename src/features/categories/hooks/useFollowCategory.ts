"use client";

import { useCallback } from "react";

import { useOptimisticToggle } from "@/lib/api";
import { useCategoryControllerFollowCategory } from "@/lib/api/generated/hooks/categories/categories";
import { useResolvedQueryClient } from "@/providers/QueryProvider";

import { CATEGORY_KEYS } from "@/features/categories/query-keys";

import type { OptimisticToggleError } from "@/lib/api";

export interface UseFollowCategoryResult {
  isPending: boolean;

  lastError: OptimisticToggleError | null;

  follow: () => Promise<void>;

  unfollow: () => Promise<void>;
}

const NOOP = async (): Promise<void> => {
  return;
};

export function useFollowCategory(id: string | null): UseFollowCategoryResult {
  const queryClient = useResolvedQueryClient();
  const { mutateAsync } = useCategoryControllerFollowCategory(
    undefined,
    queryClient,
  );
  const keysToInvalidate = id
    ? ([CATEGORY_KEYS.followed(), CATEGORY_KEYS.details()] as const)
    : [];

  const { status, lastError, toggle } = useOptimisticToggle({
    currentValue: false,
    toggle: id ? () => mutateAsync({ id }) : () => Promise.resolve(),
    keysToInvalidate,
  });

  const follow = useCallback(async (): Promise<void> => {
    if (id === null) {
      return NOOP();
    }
    await toggle();
  }, [id, toggle]);

  return {
    isPending: status === "pending",
    lastError,
    follow,
    unfollow: NOOP,
  };
}
