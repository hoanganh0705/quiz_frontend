import type {
  categoryControllerCreateCategory,
  categoryControllerDeleteCategory,
  categoryControllerGetCategoryBySlug,
  categoryControllerListCategories,
  categoryControllerUpdateCategory,
} from "@/lib/api/generated/hooks/categories/categories";
import type {
  CategoryControllerListCategories200,
  CategoryResponseDto,
} from "@/lib/api/generated/schemas";

export type {
  CreateCategoryDto,
  UpdateCategoryDto,
} from "@/lib/api/generated/schemas";

export type CategoryControllerListCategoriesResult = Awaited<
  ReturnType<typeof categoryControllerListCategories>
>;
export type CategoryControllerCreateCategoryResult = Awaited<
  ReturnType<typeof categoryControllerCreateCategory>
>;
export type CategoryControllerGetCategoryBySlugResult = Awaited<
  ReturnType<typeof categoryControllerGetCategoryBySlug>
>;
export type CategoryControllerUpdateCategoryResult = Awaited<
  ReturnType<typeof categoryControllerUpdateCategory>
>;
export type CategoryControllerDeleteCategoryResult = Awaited<
  ReturnType<typeof categoryControllerDeleteCategory>
>;

export type Category = CategoryResponseDto;
export type CategoryListResponse = CategoryControllerListCategories200;
