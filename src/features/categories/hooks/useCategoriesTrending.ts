"use client";

import { ApiError, coerceToApiError } from "@/lib/api";
import { useCategoryControllerGetTrendingCategories } from "@/lib/api/generated/hooks/categories/categories";
import { getQueryClient } from "@/providers/QueryProvider";

import { CATEGORY_KEYS } from "@/features/categories/query-keys";

import type { RankedCategoryResponseDto } from "@/lib/api/generated/schemas";

export interface UseCategoriesTrendingParams {
  limit?: number;
}

export interface UseCategoriesTrendingResult {
  categories: readonly RankedCategoryResponseDto[];
  isLoading: boolean;
  error: ApiError | null;
}

export function useCategoriesTrending(
  params: UseCategoriesTrendingParams = {},
): UseCategoriesTrendingResult {
  const { data, error, isLoading } = useCategoryControllerGetTrendingCategories(
    { limit: params.limit },
    {
      query: {
        queryKey: CATEGORY_KEYS.trending(params),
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
