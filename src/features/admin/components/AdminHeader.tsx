"use client";

import Link from "next/link";

import { Bell, LogOut } from "lucide-react";

import { AdminBreadcrumb } from "@/features/admin/components/AdminBreadcrumb";
import { useAdminRole } from "@/features/admin/hooks/useAdminRole";
import { useLogout } from "@/features/auth/hooks/use-logout";

import { ModeToggle } from "@/components/shell/ModeToggle";
import { Button } from "@/components/ui/Button";
import { SidebarTrigger, useSidebar } from "@/components/ui/Sidebar";

function formatRoleBadge(role: string | null): string {
  if (role === "super_admin") return "Super Admin";
  if (role === "moderator") return "Moderator";
  if (role === "admin") return "Admin";
  return "Staff";
}

export function AdminHeader() {
  const { logout } = useLogout();
  const { role } = useAdminRole();
  const { state, isMobile } = useSidebar();

  const isDesktopSidebarOpen = !isMobile && state === "expanded";

  return (
    <header className="sticky top-0 z-40 flex h-[72px] w-full shrink-0 items-center border-b-2 border-border bg-background px-4 sm:px-6 gap-4">
      {!isDesktopSidebarOpen ? (
        <SidebarTrigger aria-label="Toggle sidebar" />
      ) : null}

      <div className="flex-1 min-w-0">
        <AdminBreadcrumb />
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <Button
          asChild
          variant="outline"
          size="icon"
          className="size-11 rounded-full hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
        >
          <Link href="/notifications" aria-label="Notifications">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </Link>
        </Button>

        <ModeToggle />

        <div className="hidden sm:flex items-center gap-1.5 rounded-full border-2 border-border bg-brutal-yellow px-3.5 py-1.5 brutal-shadow-xs">
          <span className="font-mono text-xs font-extrabold text-sidebar-accent-foreground">
            {formatRoleBadge(role)}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Sign out"
          onClick={() => logout()}
          className="size-11 rounded-full hover:bg-destructive hover:text-destructive-foreground"
        >
          <LogOut className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>
    </header>
  );
}
