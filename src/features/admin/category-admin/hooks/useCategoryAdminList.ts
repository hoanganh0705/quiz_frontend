"use client";

import { useQuery } from "@tanstack/react-query";

import { ApiError, collectAllCursorPages } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import { listCategories } from "@/features/categories/services/categories.service";

import { CATEGORY_ADMIN_LIST_KEY } from "../cache/category-cache-keys";

import type {
  CategoryAdminListItem,
  CategoryListItem,
  DeletedCategoryListItem,
} from "../category-types";

export { CATEGORY_ADMIN_LIST_KEY };

const CATEGORY_PAGE_LIMIT = 100;

export interface UseCategoryAdminList {
  active: CategoryListItem[];

  softDeleted: DeletedCategoryListItem[];

  all: CategoryAdminListItem[];

  isLoading: boolean;

  isValidating: boolean;

  error: ApiError | null;

  mutate: () => void;
}

export function useCategoryAdminList(): UseCategoryAdminList {
  const { data, error, isLoading, isFetching, refetch } = useQuery<
    CategoryAdminListItem[],
    ApiError
  >(
    {
      queryKey: [CATEGORY_ADMIN_LIST_KEY],
      queryFn: async (): Promise<CategoryAdminListItem[]> => {
        const rawItems = await collectAllCursorPages(
          (cursor) =>
            listCategories({
              cursor,
              limit: CATEGORY_PAGE_LIMIT,
            }),
          { getId: (item) => item.categoryId },
        );

        return rawItems.map((item) => {
          const raw = item as unknown as { deletedAt?: string | null };
          if (raw.deletedAt && raw.deletedAt !== null) {
            return {
              categoryId: item.categoryId,
              name: item.name,
              description: item.description ?? null,
              slug: item.slug,
              imageUrl: item.imageUrl ?? null,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
              deletedAt: String(raw.deletedAt),
            } satisfies DeletedCategoryListItem;
          }
          return {
            categoryId: item.categoryId,
            name: item.name,
            description: item.description ?? null,
            slug: item.slug,
            imageUrl: item.imageUrl ?? null,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
            deletedAt: null,
          } satisfies CategoryListItem;
        });
      },
    },
    getQueryClient(),
  );

  const items: CategoryAdminListItem[] = data ?? [];
  const active: CategoryListItem[] = items.filter(
    (category) => category.deletedAt === null,
  ) as CategoryListItem[];
  const softDeleted: DeletedCategoryListItem[] = items.filter(
    (category) => category.deletedAt !== null,
  ) as DeletedCategoryListItem[];

  return {
    active,
    softDeleted,
    all: items,
    isLoading: isLoading && data === undefined,
    isValidating: isFetching,
    error: error != null && "code" in error ? (error as ApiError) : null,
    mutate: () => {
      void refetch();
    },
  };
}
