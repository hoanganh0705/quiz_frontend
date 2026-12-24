import Link from "next/link";

import { Activity, ArrowUpRight, Eye } from "lucide-react";

import { ADMIN_DASHBOARD_QUICK_LINKS } from "@/features/admin/config/admin-nav-registry";
import { AdminDashboardStatsGrid } from "@/features/admin/dashboard";

import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function AdminDashboardPage() {
  return (
    <div className={`${PAGE_CONTAINER_CLASS} space-y-6`}>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-border pb-6">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Dashboard
          </h1>
        </div>
        <Button asChild className="h-10 rounded-full gap-2 px-5 shrink-0 self-start sm:self-auto">
          <Link href="/" aria-label="View the public site">
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>View Site</span>
          </Link>
        </Button>
      </div>

      {/* Platform Aggregate Stats */}
      <AdminDashboardStatsGrid />

      {/* Quick Actions Card */}
      <Card
        className="py-6 sm:py-8"
        data-testid="admin-dashboard-quick-actions"
      >
        <CardHeader className="px-6 sm:px-8">
          <CardTitle className="text-xl font-extrabold">Quick Actions</CardTitle>
          <CardDescription>Common management tasks</CardDescription>
        </CardHeader>
        <CardContent className="px-6 sm:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {ADMIN_DASHBOARD_QUICK_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center justify-between rounded-2xl border-2 border-border bg-card px-4 py-4 brutal-shadow-xs transition-colors hover:bg-accent/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-9 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground shrink-0">
                    <link.icon
                      className="h-4 w-4 stroke-[2.25]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">
                      {link.quickActionLabel ?? link.label}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {link.description}
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  className="h-4 w-4 text-muted-foreground group-hover:text-foreground shrink-0 ml-2"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Platform Activity Strip */}
      <Card className="py-0 bg-brutal-yellow-soft bg-editorial-grid">
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="flex size-11 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground shrink-0">
              <Activity className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-extrabold text-foreground">
                Platform Activity & Audit Log
              </h2>
              <p className="text-sm text-foreground-secondary">
                Inspect live administrative actions, role modifications, and moderation decisions.
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            className="shrink-0 gap-2 rounded-full bg-card px-5 self-start sm:self-auto hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
          >
            <Link href="/admin/audit" aria-label="Open the audit log">
              <span>Open Audit Log</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
