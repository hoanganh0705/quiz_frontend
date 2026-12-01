"use client";

import { useId } from "react";

import { RotateCcw } from "lucide-react";

import { getQueryClient } from "@/providers/QueryProvider";

import { useCategoryRelated } from "@/features/categories/hooks/useCategoryRelated";
import { CATEGORY_KEYS } from "@/features/categories/query-keys";

import { CategoryCard, CategoryCardSkeleton } from "@/components/primitives";
import { Button } from "@/components/ui/Button";

const STRIP_CONTAINER =
  "-mx-1 flex gap-4 overflow-x-auto px-1 py-1.5 snap-x snap-proximity scroll-mt-16 scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

export interface RelatedCategoriesStripProps {
  slug: string;
}

export function RelatedCategoriesStrip({
  slug,
}: RelatedCategoriesStripProps): React.ReactElement | null {
  const headingId = useId();
  const { categories, isLoading, error } = useCategoryRelated(slug, {
    limit: 6,
  });
  const queryKey = CATEGORY_KEYS.related(slug, { limit: 6 });

  if (isLoading) {
    return (
      <section
        className="mt-12 pt-6 border-t border-border/60 space-y-3"
        aria-label="Related categories"
        aria-busy="true"
        data-testid="related-categories-strip-loading"
      >
        <h2
          id={headingId}
          className="text-base font-semibold tracking-tight text-foreground"
        >
          Related categories
        </h2>
        <div className={STRIP_CONTAINER}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="w-64 shrink-0 snap-start"
              data-testid="related-categories-strip-skeleton"
            >
              <CategoryCardSkeleton />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="mt-12 pt-6 border-t border-border/60 space-y-2"
        aria-labelledby={headingId}
        data-testid="related-categories-strip-error"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id={headingId}
            className="text-base font-semibold tracking-tight text-foreground"
          >
            Related categories
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              void getQueryClient().invalidateQueries({ queryKey })
            }
            data-testid="related-categories-strip-retry"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
        <p className="text-sm text-muted-foreground" role="status">
          Couldn&apos;t load related categories.
        </p>
      </section>
    );
  }

  if (categories.length === 0) {
    return null;
  }

  return (
    <section
      className="mt-12 pt-6 border-t border-border/60 space-y-3"
      aria-labelledby={headingId}
      data-testid="related-categories-strip"
    >
      <h2
        id={headingId}
        className="text-base font-semibold tracking-tight text-foreground"
      >
        Related categories
      </h2>
      <div className={STRIP_CONTAINER}>
        {categories.map((category) => (
          <div key={category.categoryId} className="w-64 shrink-0 snap-start">
            <CategoryCard category={category} />
          </div>
        ))}
      </div>
    </section>
  );
}
