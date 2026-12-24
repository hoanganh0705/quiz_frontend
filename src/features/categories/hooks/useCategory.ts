"use client";

import { ApiError, coerceToApiError } from "@/lib/api";
import { useCategoryControllerGetCategoryBySlug } from "@/lib/api/generated/hooks/categories/categories";
import { getQueryClient } from "@/providers/QueryProvider";

import { CATEGORY_KEYS } from "@/features/categories/query-keys";

import type { CategoryResponseDto } from "@/lib/api/generated/schemas";

export interface UseCategoryResult {
  category: CategoryResponseDto | null;
  isLoading: boolean;
  error: ApiError | null;
  notFound: boolean;
}

export function useCategory(idOrSlug: string): UseCategoryResult {
  const { data, error, isLoading } = useCategoryControllerGetCategoryBySlug(
    idOrSlug,
    {
      query: {
        queryKey: CATEGORY_KEYS.detail(idOrSlug),
        enabled: Boolean(idOrSlug),
      },
    },
    getQueryClient(),
  );

  const apiError = error ? coerceToApiError(error) : null;
  const notFound = apiError?.status === 404;

  return {
    category: data?.data ?? null,
    isLoading,
    error: apiError,
    notFound,
  };
}
