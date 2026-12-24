"use client";

import { ApiError, coerceToApiError } from "@/lib/api";
import { useCategoryControllerGetPopularCategories } from "@/lib/api/generated/hooks/categories/categories";
import { getQueryClient } from "@/providers/QueryProvider";

import { CATEGORY_KEYS } from "@/features/categories/query-keys";

import type { RankedCategoryResponseDto } from "@/lib/api/generated/schemas";

export interface UseCategoriesRankedParams {
  limit?: number;
}

export interface UseCategoriesRankedResult {
  categories: readonly RankedCategoryResponseDto[];
  isLoading: boolean;
  error: ApiError | null;
}

export function useCategoriesRanked(
  params: UseCategoriesRankedParams = {},
): UseCategoriesRankedResult {
  const { data, error, isLoading } = useCategoryControllerGetPopularCategories(
    { limit: params.limit },
    {
      query: {
        queryKey: CATEGORY_KEYS.ranked(params),
      },
    },
    getQueryClient(),
  );

  return {
    categories: data?.data ?? [],
    isLoading,
    error: error ? coerceToApiError(error) : null,
  };
}
