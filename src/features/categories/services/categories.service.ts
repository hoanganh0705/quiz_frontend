import { categoryControllerListCategories } from "@/lib/api/generated/hooks/categories/categories";

export interface ListCategoriesParams {
  cursor?: string;
  limit?: number;
}

export async function listCategories(params?: ListCategoriesParams) {
  return categoryControllerListCategories(params);
}
