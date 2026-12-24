"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { LoadMoreButton } from "@/components/ui/Pagination";

import { SocialListErrorState } from "./SocialListErrorState";
import { SocialListSkeleton } from "./SocialListSkeleton";

import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { ApiError } from "@/lib/api";

export interface SocialUserListEmptyConfig {
  icon: LucideIcon;
  title: string;
  description: string;
  testId?: string;
}

type DataAttributes = Record<`data-${string}`, string | number | undefined>;

export interface SocialUserListShellProps {
  itemCount: number;
  isLoading: boolean;
  isStale?: boolean;
  error: ApiError | null;
  onRetry?: () => void;
  /**
   * When `"when-empty"` (default), renders the error state only if `itemCount === 0`.
   * When `"always"`, renders the error state whenever `error !== null`.
   */
  errorDisplay?: "when-empty" | "always";

  skeleton?: ReactNode;
  errorFallback?: ReactNode;
  empty?: SocialUserListEmptyConfig;
  emptyFallback?: ReactNode;

  stateWrapperClassName?: string;
  loadingTestId?: string;
  loadingClassName?: string;
  errorTestId?: string;
  errorClassName?: string;
  emptyTestId?: string;
  emptyClassName?: string;
  emptyWrapperProps?: HTMLAttributes<HTMLDivElement> & DataAttributes;
  emptyHeader?: ReactNode;

  as?: "section" | "div";
  listTestId?: string;
  ariaLabel?: string;
  listClassName?: string;
  listDataAttributes?: DataAttributes;
  header?: ReactNode;
  wrapList?: (list: ReactElement) => ReactElement;
  children: ReactNode;

  hasMore?: boolean;
  onLoadMore?: () => void;
  loadMoreTestId?: string;
  loadMoreClassName?: string;
}

function wrapIfNeeded(
  content: ReactElement,
  className?: string,
  testId?: string,
): ReactElement {
  if (!className && !testId) {
    return content;
  }
  return (
    <div data-testid={testId} className={className}>
      {content}
    </div>
  );
}

export function SocialUserListShell({
  itemCount,
  isLoading,
  isStale = false,
  error,
  onRetry,
  errorDisplay = "when-empty",
  skeleton,
  errorFallback,
  empty,
  emptyFallback,
  stateWrapperClassName,
  loadingTestId,
  loadingClassName,
  errorTestId,
  errorClassName,
  emptyTestId,
  emptyClassName,
  emptyWrapperProps,
  emptyHeader,
  as = "section",
  listTestId,
  ariaLabel,
  listClassName = "flex flex-col gap-2",
  listDataAttributes,
  header,
  wrapList,
  children,
  hasMore = false,
  onLoadMore,
  loadMoreTestId,
  loadMoreClassName = "justify-start pt-0",
}: SocialUserListShellProps): ReactElement {
  if (isLoading && itemCount === 0) {
    const content = <>{skeleton ?? <SocialListSkeleton />}</>;
    return wrapIfNeeded(
      content,
      loadingClassName ?? stateWrapperClassName,
      loadingTestId,
    );
  }

  const shouldShowError =
    error !== null && (errorDisplay === "always" || itemCount === 0);
  if (shouldShowError) {
    const content = errorFallback ? (
      <>{errorFallback}</>
    ) : (
      <SocialListErrorState
        error={error}
        isStale={isStale}
        onRetry={() => {
          onRetry?.();
        }}
      />
    );
    return wrapIfNeeded(
      content,
      errorClassName ?? stateWrapperClassName,
      errorTestId,
    );
  }

  if (itemCount === 0) {
    const emptyNode = emptyFallback ? (
      <>{emptyFallback}</>
    ) : empty ? (
      <EmptyState
        icon={empty.icon}
        title={empty.title}
        description={empty.description}
        data-testid={empty.testId}
        size="sm"
      />
    ) : null;

    if (emptyWrapperProps || emptyHeader || emptyClassName || emptyTestId) {
      return (
        <div
          data-testid={emptyTestId}
          className={emptyClassName}
          {...emptyWrapperProps}
        >
          {emptyHeader}
          {emptyNode}
        </div>
      );
    }

    return wrapIfNeeded(<>{emptyNode}</>, stateWrapperClassName);
  }

  const Container = as;
  const listElement = (
    <Container
      data-testid={listTestId}
      aria-label={ariaLabel}
      className={listClassName}
      {...listDataAttributes}
    >
      {header}
      {children}
      {onLoadMore && (
        <LoadMoreButton
          hasMore={hasMore}
          isLoading={isLoading}
          onLoadMore={onLoadMore}
          data-testid={loadMoreTestId}
          className={loadMoreClassName}
        />
      )}
    </Container>
  );

  return wrapList ? wrapList(listElement) : listElement;
}
