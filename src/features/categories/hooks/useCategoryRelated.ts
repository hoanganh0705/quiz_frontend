"use client";

import { useQuery } from "@tanstack/react-query";

import { getQueryClient } from "@/providers/QueryProvider";

import { ApiError, coerceToApiError } from "@/lib/api";

import { CATEGORY_KEYS } from "@/features/categories/query-keys";
import { getRelatedCategories } from "@/features/categories/services/categories.service";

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
  const { data, error, isLoading } = useQuery(
    {
      queryKey: CATEGORY_KEYS.related(slug, params),
      queryFn: async () => {
        const result = await getRelatedCategories(slug, {
          limit: params.limit,
        });
        return result.data ?? [];
      },
      enabled: Boolean(slug),
    },
    getQueryClient(),
  );

  return {
    categories: data ?? [],
    isLoading,
    error: error ? coerceToApiError(error) : null,
  };
}
