"use client";

import { ShieldAlert } from "lucide-react";

import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { usePermission } from "@/features/admin/hooks/usePermission";

import { Skeleton } from "@/components/ui/Skeleton";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

import { ConsistencyCheckPanel } from "./ConsistencyCheckPanel";
import { PeriodResetPanel } from "./PeriodResetPanel";
import { RecalculateRankingPanel } from "./RecalculateRankingPanel";

export function RankingAdminSkeleton(): React.ReactElement {
  return (
    <div
      data-testid="ranking-admin-permission-pending"
      className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}
    >
      <div className="pb-6">
        <Skeleton className="h-9 w-44" />
      </div>
      <Skeleton className="h-44 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function RankingAdminPage(): React.ReactElement {
  const permission = usePermission("ranking_recalculate");

  if (permission.isLoading) {
    return <RankingAdminSkeleton />;
  }

  if (!permission.hasPermission) {
    return (
      <div
        data-testid="ranking-admin-permission-denied"
        className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}
      >
        <AdminPageHeader title="Rankings" />
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-border bg-card p-6 shadow-xs"
        >
          <div className="flex aspect-square size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <ShieldAlert className="size-4" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">
              Insufficient permissions
            </h2>
            <p className="text-sm text-muted-foreground max-w-xl">
              Your account doesn&apos;t have ranking administration access.
              Contact a platform administrator if you need to run integrity
              checks or manage competition periods.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="ranking-admin-page"
      className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}
    >
      <AdminPageHeader title="Rankings" />

      {/* 1. Diagnostics & Health Inspection (Full-Width Console) */}
      <section aria-label="Ranking Diagnostics">
        <ConsistencyCheckPanel />
      </section>

      {/* 2. Operations & Lifecycle Management (Balanced Equal-Height 2-Column Grid) */}
      <section aria-label="Ranking Operations">
        <div
          data-testid="ranking-admin-grid"
          className="grid grid-cols-1 gap-6 md:grid-cols-2 items-stretch"
        >
          <RecalculateRankingPanel />
          <PeriodResetPanel />
        </div>
      </section>
    </div>
  );
}
