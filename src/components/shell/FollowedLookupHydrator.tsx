"use client";

import { useFollowedCategories } from "@/features/categories/hooks/useFollowedCategories";

export function FollowedLookupHydrator(): null {
  useFollowedCategories();
  return null;
}
