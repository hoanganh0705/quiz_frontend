import { Skeleton } from "@/components/ui/Skeleton";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

const GRID_COLUMNS: Record<2 | 3 | 4 | 5, string> = {
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  5: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5",
};

const STATS_COLUMNS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
};

function PageHeaderSkeleton({ showAction }: { showAction?: boolean }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-8 md:h-9 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {showAction && <Skeleton className="h-9 w-32 rounded-md shrink-0" />}
    </header>
  );
}

export interface CardGridPageSkeletonProps {
  ariaLabel?: string;
  testId?: string;
  gridTestId?: string;
  showHeaderAction?: boolean;
  showTabs?: boolean;
  showFilterBar?: boolean;
  showStatsRow?: boolean;
  statsCount?: 1 | 2 | 3 | 4;
  cards?: number;
  columns?: 2 | 3 | 4 | 5;
  cardVariant?: "media" | "block";
  cardHeightClass?: string;
  showFooterSection?: boolean;
}

export function CardGridPageSkeleton({
  ariaLabel = "Loading page",
  testId,
  gridTestId,
  showHeaderAction = false,
  showTabs = false,
  showFilterBar = false,
  showStatsRow = false,
  statsCount = 4,
  cards = 8,
  columns = 4,
  cardVariant = "block",
  cardHeightClass = "h-48",
  showFooterSection = false,
}: CardGridPageSkeletonProps) {
  return (
    <main
      className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}
      role="status"
      aria-busy="true"
      aria-label={ariaLabel}
      data-testid={testId}
    >
      <PageHeaderSkeleton showAction={showHeaderAction} />

      {showStatsRow && (
        <div className={cn("grid gap-4", STATS_COLUMNS[statsCount])}>
          {Array.from({ length: statsCount }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      )}

      {showTabs && (
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
        </div>
      )}

      {showFilterBar && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-9 w-full sm:max-w-xs rounded-md" />
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-28 rounded-md" />
          </div>
        </div>
      )}

      <div
        className={cn("grid gap-4", GRID_COLUMNS[columns])}
        data-testid={gridTestId}
      >
        {Array.from({ length: cards }).map((_, i) =>
          cardVariant === "media" ? (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <Skeleton className="h-40 w-full rounded-none" />
              <div className="space-y-2.5 p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-8 w-full rounded-md" />
              </div>
            </div>
          ) : (
            <Skeleton
              key={i}
              className={cn("w-full rounded-xl", cardHeightClass)}
            />
          ),
        )}
      </div>

      {showFooterSection && <Skeleton className="h-48 w-full rounded-xl" />}
    </main>
  );
}

export interface TablePageSkeletonProps {
  ariaLabel?: string;
  testId?: string;
  showHeaderAction?: boolean;
  showToolbar?: boolean;
  rows?: number;
}

export function TablePageSkeleton({
  ariaLabel = "Loading table",
  testId,
  showHeaderAction = false,
  showToolbar = true,
  rows = 8,
}: TablePageSkeletonProps) {
  return (
    <main
      className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}
      role="status"
      aria-busy="true"
      aria-label={ariaLabel}
      data-testid={testId}
    >
      <PageHeaderSkeleton showAction={showHeaderAction} />

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {showToolbar && (
          <div className="flex flex-col gap-3 border-b border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
              <Skeleton className="h-9 w-full sm:max-w-xs rounded-md" />
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-8 w-16 rounded-md" />
                <Skeleton className="h-8 w-20 rounded-md" />
                <Skeleton className="h-8 w-16 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-8 w-24 rounded-md shrink-0" />
          </div>
        )}

        <div className="divide-y divide-border/60">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-48 max-w-full" />
                  <Skeleton className="h-3 w-32 max-w-full" />
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Skeleton className="h-5 w-20 rounded-md" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-8 w-16 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export interface ListPageSkeletonProps {
  ariaLabel?: string;
  testId?: string;
  showHeaderAction?: boolean;
  showSearchBar?: boolean;
  showStatsRow?: boolean;
  statsCount?: 2 | 3 | 4;
  rows?: number;
  rowHeightClass?: string;
  splitLayout?: "none" | "sidebar-left" | "sidebar-right";
}

export function ListPageSkeleton({
  ariaLabel = "Loading list",
  testId,
  showHeaderAction = false,
  showSearchBar = false,
  showStatsRow = false,
  statsCount = 4,
  rows = 6,
  rowHeightClass = "h-16",
  splitLayout = "none",
}: ListPageSkeletonProps) {
  const listContent = (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className={cn("w-full rounded-xl", rowHeightClass)} />
      ))}
    </div>
  );

  const sidebarContent = (
    <aside className="space-y-4">
      <Skeleton className="h-56 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-xl" />
    </aside>
  );

  return (
    <main
      className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}
      role="status"
      aria-busy="true"
      aria-label={ariaLabel}
      data-testid={testId}
    >
      <PageHeaderSkeleton showAction={showHeaderAction} />

      {showSearchBar && (
        <Skeleton className="h-10 w-full max-w-2xl rounded-md" />
      )}

      {showStatsRow && (
        <div className={cn("grid gap-4", STATS_COLUMNS[statsCount])}>
          {Array.from({ length: statsCount }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      )}

      {splitLayout === "sidebar-left" ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">{sidebarContent}</div>
          <div className="lg:col-span-8">{listContent}</div>
        </div>
      ) : splitLayout === "sidebar-right" ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">{listContent}</div>
          <div className="lg:col-span-4">{sidebarContent}</div>
        </div>
      ) : (
        listContent
      )}
    </main>
  );
}

export interface AuthFormPageSkeletonProps {
  ariaLabel?: string;
  testId?: string;
  fields?: number;
  showSocialDivider?: boolean;
}

export function AuthFormPageSkeleton({
  ariaLabel = "Loading authentication",
  testId,
  fields = 2,
  showSocialDivider = false,
}: AuthFormPageSkeletonProps) {
  return (
    <main
      className="flex min-h-screen w-full items-center justify-center bg-background p-4"
      role="status"
      aria-busy="true"
      aria-label={ariaLabel}
      data-testid={testId}
    >
      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="space-y-2 text-center">
          <Skeleton className="mx-auto h-8 w-44" />
          <Skeleton className="mx-auto h-4 w-64 max-w-full" />
        </div>

        <div className="space-y-4">
          {Array.from({ length: fields }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          ))}
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {showSocialDivider && (
          <div className="space-y-3 pt-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        )}
      </div>
    </main>
  );
}
