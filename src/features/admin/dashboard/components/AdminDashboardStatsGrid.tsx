"use client";

import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Trophy,
  Users,
} from "lucide-react";

import { useAdminDashboardStats } from "@/features/admin/dashboard/hooks/useAdminDashboardStats";

import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

function AdminDashboardStatsSkeleton() {
  return (
    <section
      aria-label="Loading platform statistics"
      data-testid="admin-dashboard-stats-skeleton"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <Card
          key={index}
          className="rounded-2xl border-border/70 bg-card/75 shadow-xs"
        >
          <CardContent className="p-5 space-y-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3.5 w-36" />
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

export function AdminDashboardStatsGrid() {
  const { stats, isLoading, error, refetch } = useAdminDashboardStats();

  if (isLoading) {
    return <AdminDashboardStatsSkeleton />;
  }

  if (error || !stats) {
    return (
      <Card
        role="alert"
        data-testid="admin-dashboard-stats-error"
        className="rounded-2xl border-destructive/40 bg-destructive/5 shadow-xs"
      >
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-sm">
              <p className="font-medium text-foreground">
                Could not load platform statistics
              </p>
              <p className="text-muted-foreground">
                {error?.message || "Please try again in a moment."}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refetch}
            data-testid="admin-dashboard-stats-retry"
          >
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const cards = [
    {
      id: "users",
      label: "Registered Users",
      value: stats.totalUsers.toLocaleString(),
      sublabel: `+${stats.newUsersLast7Days.toLocaleString()} in last 7 days`,
      icon: Users,
      accent: "bg-brand/10 text-brand",
    },
    {
      id: "quizzes",
      label: "Published Quizzes",
      value: stats.publishedQuizzes.toLocaleString(),
      sublabel: `${stats.totalQuizzes.toLocaleString()} total created`,
      icon: BookOpen,
      accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      id: "attempts",
      label: "Completed Attempts",
      value: stats.completedAttempts.toLocaleString(),
      sublabel: `${stats.averageScore.toFixed(1)}% avg score`,
      icon: CheckCircle2,
      accent: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
    {
      id: "operations",
      label: "Active Tournaments",
      value: stats.openTournaments.toLocaleString(),
      sublabel: `${stats.auditEventsLast24Hours.toLocaleString()} audit events (24h)`,
      icon: Trophy,
      accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
  ] as const;

  return (
    <section
      aria-label="Platform statistics"
      data-testid="admin-dashboard-stats"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {cards.map((card) => (
        <Card
          key={card.id}
          data-testid={`admin-dashboard-stat-${card.id}`}
          className="rounded-2xl border-border/70 bg-card/75 shadow-xs backdrop-blur-sm"
        >
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-muted-foreground">
                {card.label}
              </span>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.accent}`}
              >
                <card.icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {card.value}
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
              {card.sublabel}
            </p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
