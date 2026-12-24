import {
  categoryControllerCreateCategory,
  categoryControllerDeleteCategory,
  categoryControllerRestoreCategory,
  categoryControllerUpdateCategory,
} from "@/lib/api/generated/hooks/categories/categories";

import type {
  CategoryResponseDto,
  CreateCategoryDto,
  UpdateCategoryDto,
} from "@/lib/api/generated/schemas";

export type CategoryDto = CategoryResponseDto;

export async function createCategory(
  input: CreateCategoryDto,
): Promise<CategoryDto> {
  const wrapped = await categoryControllerCreateCategory(input);
  return (
    (wrapped.data.data as CategoryDto) ??
    (wrapped.data as unknown as CategoryDto)
  );
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryDto,
): Promise<CategoryDto> {
  const wrapped = await categoryControllerUpdateCategory(id, input);
  return (
    (wrapped.data.data as CategoryDto) ??
    (wrapped.data as unknown as CategoryDto)
  );
}

export async function deleteCategory(id: string): Promise<void> {
  await categoryControllerDeleteCategory(id);
}

export async function restoreCategory(id: string): Promise<CategoryDto> {
  // CATEGORY_SLUG_CONFLICT
  const wrapped = await categoryControllerRestoreCategory(id);
  return (
    (wrapped.data.data as CategoryDto) ??
    (wrapped.data as unknown as CategoryDto)
  );
}
