"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Loader2 } from "lucide-react";

import {
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/Sidebar";

import { cn } from "@/shared/utils/merge-class-names";

import { useAdminNav } from "../hooks/useAdminNav";

import type { AdminNavEntry } from "../hooks/useAdminNav";

function isEntryActive(
  entry: AdminNavEntry,
  pathname: string,
  allEntries: AdminNavEntry[],
): boolean {
  if (entry.href === "/admin") {
    return pathname === "/admin";
  }
  if (pathname === entry.href) {
    return true;
  }
  if (pathname.startsWith(entry.href + "/")) {
    // If another entry is a more specific match for this pathname, this parent entry is NOT active
    const hasMoreSpecificMatch = allEntries.some(
      (other) =>
        other.href !== entry.href &&
        other.href.startsWith(entry.href) &&
        (pathname === other.href || pathname.startsWith(other.href + "/")),
    );
    return !hasMoreSpecificMatch;
  }
  return false;
}

function NavItem({
  entry,
  allEntries,
}: {
  entry: AdminNavEntry;
  allEntries: AdminNavEntry[];
}) {
  const pathname = usePathname() ?? "";
  const { isMobile, setOpenMobile } = useSidebar();
  const active = isEntryActive(entry, pathname, allEntries);

  return (
    <SidebarMenuItem
      key={entry.href}
      data-testid={`admin-nav-item-${entry.href.replace(/\//g, "-")}`}
      className="min-w-0"
    >
      <Link
        href={entry.href}
        onClick={() => {
          if (isMobile) setOpenMobile(false);
        }}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-full border-2 px-3.5 py-1.5 text-[17px] leading-snug transition-colors",
          active
            ? "border-sidebar-border bg-sidebar-accent font-bold text-sidebar-accent-foreground brutal-shadow-xs"
            : "border-transparent font-semibold text-sidebar-foreground/95 hover:border-sidebar-border hover:bg-brutal-yellow hover:text-sidebar-accent-foreground hover:brutal-shadow-xs",
        )}
      >
        {entry.icon && (
          <entry.icon
            className={cn(
              "size-4 shrink-0 stroke-[2.25]",
              active
                ? "text-sidebar-accent-foreground"
                : "text-sidebar-foreground/85",
            )}
            aria-hidden="true"
          />
        )}
        <span className="truncate">{entry.label}</span>
      </Link>
    </SidebarMenuItem>
  );
}

function NavSkeleton({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <SidebarMenuItem key={i} className="min-w-0">
          <div className="flex items-center gap-2.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-sidebar-foreground/70">
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin"
              aria-hidden="true"
            />
            <span className="truncate">Loading…</span>
          </div>
        </SidebarMenuItem>
      ))}
    </>
  );
}

export function AdminNav() {
  const { isLoading, mainEntries, bottomEntries } = useAdminNav();

  if (isLoading) {
    return (
      <SidebarMenu className="space-y-0.5 min-w-0">
        <NavSkeleton count={4} />
      </SidebarMenu>
    );
  }

  const allEntries = [...mainEntries, ...bottomEntries];

  return (
    <div className="flex flex-col justify-between h-full w-full min-w-0 overflow-x-hidden">
      <SidebarMenu className="space-y-0.5 min-w-0">
        {mainEntries.map((entry) => (
          <NavItem key={entry.href} entry={entry} allEntries={allEntries} />
        ))}
      </SidebarMenu>

      {bottomEntries.length > 0 && (
        <div className="mt-4 pt-3 border-t-2 border-sidebar-border/25 w-full min-w-0">
          <SidebarMenu className="space-y-0.5 min-w-0">
            {bottomEntries.map((entry) => (
              <NavItem key={entry.href} entry={entry} allEntries={allEntries} />
            ))}
          </SidebarMenu>
        </div>
      )}
    </div>
  );
}
