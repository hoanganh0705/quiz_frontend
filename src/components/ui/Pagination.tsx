"use client";

import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

export interface LoadMoreButtonProps {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
  label?: string;
  loadingLabel?: string;
  className?: string;
  "data-testid"?: string;
}

export function LoadMoreButton({
  hasMore,
  isLoading,
  onLoadMore,
  label = "Load more",
  loadingLabel = "Loading...",
  className,
  "data-testid": testId,
}: LoadMoreButtonProps) {
  if (!hasMore && !isLoading) {
    return null;
  }

  return (
    <div className={cn("flex justify-center pt-2", className)}>
      <Button
        type="button"
        variant="outline"
        onClick={onLoadMore}
        disabled={isLoading}
        aria-busy={isLoading}
        data-testid={testId}
        className="gap-2"
      >
        {isLoading ? (
          <>
            <Loader2
              className="h-4 w-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            {loadingLabel}
          </>
        ) : (
          label
        )}
      </Button>
    </div>
  );
}

export interface OffsetPaginationProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
  isLoading?: boolean;
  className?: string;
}

export function OffsetPagination({
  page,
  totalPages,
  totalItems,
  itemLabel = "items",
  onPageChange,
  isLoading = false,
  className,
}: OffsetPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const canPrev = page > 1 && !isLoading;
  const canNext = page < totalPages && !isLoading;

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 pt-2",
        className,
      )}
    >
      <p className="font-mono text-xs tabular-nums text-muted-foreground">
        Page {page} of {totalPages}
        {typeof totalItems === "number"
          ? ` (${totalItems.toLocaleString()} ${itemLabel})`
          : null}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={!canPrev}
          className="gap-1"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={!canNext}
          className="gap-1"
        >
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
