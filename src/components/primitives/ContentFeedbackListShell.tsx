"use client";

import { AlertTriangle } from "lucide-react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";

import { Button } from "@/components/ui/Button";
import { LoadMoreButton } from "@/components/ui/Pagination";

import { cn } from "@/shared/utils/merge-class-names";

import type { ReactNode } from "react";

export interface ContentFeedbackListShellProps {
  as?: "div" | "section";
  "aria-label"?: string;
  testIdPrefix: string;
  quizId?: string;
  header?: ReactNode;
  controls?: ReactNode;
  composer?: ReactNode;
  isLoading: boolean;
  itemCount: number;
  error: unknown;
  onRetry: () => Promise<void> | void;
  errorFallbackTitle: string;
  errorFallbackBody?: string;
  skeletonCount: number;
  renderSkeleton: (index: number) => ReactNode;
  emptyIcon: ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  loadMoreLabel: string;
  loadMoreClassName?: string;
  listWrapperClassName?: string;
  itemsClassName?: string;
  itemsTestId?: string;
  children: ReactNode;
  className?: string;
}

export function ContentFeedbackListShell({
  as = "div",
  "aria-label": ariaLabel,
  testIdPrefix,
  quizId,
  header,
  controls,
  composer,
  isLoading,
  itemCount,
  error,
  onRetry,
  errorFallbackTitle,
  errorFallbackBody = "Please try again in a moment.",
  skeletonCount,
  renderSkeleton,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  hasMore,
  isLoadingMore,
  onLoadMore,
  loadMoreLabel,
  loadMoreClassName,
  listWrapperClassName,
  itemsClassName,
  itemsTestId,
  children,
  className,
}: ContentFeedbackListShellProps) {
  const Root = as;
  const errorCopy = error && isApiError(error) ? getUserCopy(error.code) : null;

  return (
    <Root
      aria-label={ariaLabel}
      className={className}
      data-testid={testIdPrefix}
      data-quiz-id={quizId}
    >
      {header}
      {controls}
      {composer}

      {isLoading && itemCount === 0 ? (
        <div
          className="flex flex-col gap-4"
          data-testid={`${testIdPrefix}-skeleton`}
        >
          {Array.from({ length: skeletonCount }, (_, idx) =>
            renderSkeleton(idx),
          )}
        </div>
      ) : error && itemCount === 0 ? (
        <div
          role="alert"
          data-testid={`${testIdPrefix}-error`}
          className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertTriangle
            className="mt-0.5 shrink-0"
            size={18}
            aria-hidden="true"
          />
          <div className="flex-1">
            <p className="font-medium text-foreground">
              {errorCopy?.title ?? errorFallbackTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {errorCopy?.body ?? errorFallbackBody}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void onRetry()}
            data-testid={`${testIdPrefix}-retry`}
          >
            Retry
          </Button>
        </div>
      ) : itemCount === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground"
          data-testid={`${testIdPrefix}-empty`}
          role="status"
        >
          <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            {emptyIcon}
          </div>
          <p className="font-medium text-foreground">{emptyTitle}</p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {emptyDescription}
          </p>
        </div>
      ) : (
        <div className={listWrapperClassName}>
          <div
            className={cn(
              "flex max-h-[32rem] flex-col overflow-y-auto pr-1",
              itemsClassName,
            )}
            data-testid={itemsTestId}
          >
            {children}
          </div>

          <LoadMoreButton
            hasMore={hasMore}
            isLoading={isLoadingMore}
            onLoadMore={onLoadMore}
            label={loadMoreLabel}
            className={loadMoreClassName}
            data-testid={`${testIdPrefix}-load-more`}
          />
        </div>
      )}
    </Root>
  );
}
