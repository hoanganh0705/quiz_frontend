"use client";

import { ApiError, coerceToApiError } from "@/lib/api";
import { useCategoryControllerGetRelatedCategories } from "@/lib/api/generated/hooks/categories/categories";
import { getQueryClient } from "@/providers/QueryProvider";

import { CATEGORY_KEYS } from "@/features/categories/query-keys";

import type { CategoryResponseDto } from "@/lib/api/generated/schemas";

export interface UseCategoryRelatedParams {
  limit?: number;
}

export interface UseCategoryRelatedResult {
  categories: readonly CategoryResponseDto[];
  isLoading: boolean;
  error: ApiError | null;
}

export function useCategoryRelated(
  slug: string,
  params: UseCategoryRelatedParams = {},
): UseCategoryRelatedResult {
  const { data, error, isLoading } = useCategoryControllerGetRelatedCategories(
    slug,
    { limit: params.limit },
    {
      query: {
        queryKey: CATEGORY_KEYS.related(slug, params),
        enabled: Boolean(slug),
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
