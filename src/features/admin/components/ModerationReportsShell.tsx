"use client";

import { useCallback, useRef } from "react";

import { RefreshCw, ShieldAlert } from "lucide-react";

import {
  ModerationLoadMoreButton,
  useScrollPreserveBoundary,
} from "@/features/admin/components/ModerationShared";
import {
  MODERATION_SHOW_OPTIONS,
  type ModerationRowStatus,
} from "@/features/admin/utils/moderation";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

export interface ModerationReportsShellProps {
  testIdPrefix: string;
  sidePanelTestIdPrefix: string;
  filterAriaLabel: string;
  show: ModerationRowStatus;
  onShowChange: (next: ModerationRowStatus) => void;
  itemCount: number;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  hasError: boolean;
  onRefresh: () => void;
  onLoadMore: () => void;
  selectedReportId: string | null;
  detailPanel: React.ReactNode;
  emptyDetailDescription: string;
  listContent: React.ReactNode;
  countLabel?: React.ReactNode;
  refreshAriaLabel?: string;
  className?: string;
  children?: React.ReactNode;
}

export function ModerationReportsShell({
  testIdPrefix,
  sidePanelTestIdPrefix,
  filterAriaLabel,
  show,
  onShowChange,
  itemCount,
  isLoading,
  isLoadingMore,
  hasMore,
  hasError,
  onRefresh,
  onLoadMore,
  selectedReportId,
  detailPanel,
  emptyDetailDescription,
  listContent,
  countLabel,
  refreshAriaLabel = "Refresh reports list",
  className,
  children,
}: ModerationReportsShellProps): React.ReactElement {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);

  useScrollPreserveBoundary(scrollerRef, [itemCount]);

  const handleTabKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIndex = -1;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        nextIndex = (currentIndex + 1) % MODERATION_SHOW_OPTIONS.length;
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        nextIndex =
          (currentIndex - 1 + MODERATION_SHOW_OPTIONS.length) %
          MODERATION_SHOW_OPTIONS.length;
      } else if (event.key === "Home") {
        event.preventDefault();
        nextIndex = 0;
      } else if (event.key === "End") {
        event.preventDefault();
        nextIndex = MODERATION_SHOW_OPTIONS.length - 1;
      }

      if (nextIndex >= 0) {
        onShowChange(MODERATION_SHOW_OPTIONS[nextIndex].value);
        const buttons = tabListRef.current?.querySelectorAll<HTMLButtonElement>(
          'button[role="tab"]',
        );
        buttons?.[nextIndex]?.focus();
      }
    },
    [onShowChange],
  );

  return (
    <section
      data-testid={testIdPrefix}
      className={cn("flex flex-col gap-5", className)}
    >
      <header
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        data-testid={`${testIdPrefix}-header`}
      >
        <div
          ref={tabListRef}
          role="tablist"
          aria-label={filterAriaLabel}
          className="inline-flex rounded-2xl border-2 border-border bg-card p-1.5 gap-1.5 brutal-shadow-xs"
        >
          {MODERATION_SHOW_OPTIONS.map((option, index) => {
            const isActive = option.value === show;
            return (
              <button
                key={option.value}
                role="tab"
                type="button"
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                aria-controls={`${testIdPrefix}-${option.value}`}
                onClick={() => onShowChange(option.value)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                data-testid={`${testIdPrefix}-tab-${option.value}`}
                className={cn(
                  "rounded-xl border-2 px-4 py-1.5 text-sm font-bold transition-colors cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isActive
                    ? "border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <p
            className="text-xs font-mono font-bold tabular-nums text-foreground"
            data-testid={`${testIdPrefix}-count`}
          >
            {countLabel ?? (
              <>
                {itemCount.toLocaleString()} {show} report
                {itemCount === 1 ? "" : "s"}
              </>
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={isLoading}
            className="size-9 rounded-full hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
            aria-label={refreshAriaLabel}
            title="Refresh queue"
          >
            <RefreshCw
              className={cn("size-4", isLoading && "animate-spin")}
              aria-hidden="true"
            />
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col gap-3 w-full">
          <div
            ref={scrollerRef}
            data-testid={`${testIdPrefix}-scroller`}
            className="relative flex flex-col min-h-[420px] max-h-[75vh] overflow-y-auto rounded-2xl border-2 border-border bg-card p-4 brutal-shadow-md"
          >
            {listContent}

            {hasMore && !isLoading && !hasError ? (
              <ModerationLoadMoreButton
                isLoadingMore={isLoadingMore}
                onLoadMore={onLoadMore}
                containerTestId={`${testIdPrefix}-load-more`}
                buttonTestId={`${testIdPrefix}-load-more-button`}
                className="mt-4 flex items-center justify-center pt-2 border-t border-border/50"
              />
            ) : null}
          </div>
        </div>

        {selectedReportId !== null && detailPanel !== null ? (
          <div
            data-testid={`${sidePanelTestIdPrefix}-${selectedReportId}`}
            className="lg:col-span-7 h-[75vh] lg:sticky lg:top-6 flex flex-col"
          >
            {detailPanel}
          </div>
        ) : (
          <div className="hidden lg:flex lg:col-span-7 h-[75vh] lg:sticky lg:top-6 flex-col items-center justify-center rounded-2xl border-2 border-border bg-card bg-editorial-grid brutal-shadow-md p-8 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs mb-4">
              <ShieldAlert
                className="size-7 stroke-[2.25]"
                aria-hidden="true"
              />
            </div>
            <p className="font-display text-lg font-extrabold text-foreground">
              No report selected
            </p>
            <p className="text-sm text-muted-foreground mt-1.5 max-w-sm leading-relaxed">
              {emptyDetailDescription}
            </p>
          </div>
        )}
      </div>

      {children}
    </section>
  );
}
