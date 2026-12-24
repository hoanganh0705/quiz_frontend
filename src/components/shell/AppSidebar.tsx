"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";

import { ArrowUpRight, BookOpen, PanelLeft } from "lucide-react";

import { useAdminRole } from "@/features/admin/hooks/useAdminRole";
import { useChatUnreadCount } from "@/features/chat/hooks/useChatUnreadCount";

import { Button } from "@/components/ui/Button";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/Sidebar";

import { APP_NAV_GROUPS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

import type * as React from "react";

function isItemActive(pathname: string, url: string): boolean {
  if (url === "/") {
    return pathname === "/";
  }
  return pathname === url || pathname.startsWith(`${url}/`);
}

function useIsMac() {
  return useSyncExternalStore(
    () => () => {},
    () => /Mac|iPod|iPhone|iPad/.test(navigator.platform),
    () => false,
  );
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname() ?? "/";
  const { toggleSidebar, isMobile, setOpenMobile } = useSidebar();
  const { isLoading: isAdminLoading, permissions } = useAdminRole();
  const { totalUnread: chatUnreadCount } = useChatUnreadCount();
  const isMac = useIsMac();

  const canSeeAdmin = !isAdminLoading && permissions.length > 0;

  const activeGroupId = useMemo(() => {
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      return "admin";
    }
    const found = APP_NAV_GROUPS.find((group) =>
      group.items.some((item) => isItemActive(pathname, item.href)),
    );
    return found?.id ?? APP_NAV_GROUPS[0]?.id ?? "play";
  }, [pathname]);

  const [toggledGroups, setToggledGroups] = useState<Record<string, boolean>>(
    {},
  );

  const isGroupOpen = (groupId: string) => {
    if (groupId in toggledGroups) {
      return toggledGroups[groupId];
    }
    return groupId === activeGroupId;
  };

  const handleToggleGroup = (groupId: string) => {
    setToggledGroups((prev) => ({
      ...prev,
      [groupId]: !isGroupOpen(groupId),
    }));
  };

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar
      collapsible="offcanvas"
      className="bg-sidebar text-sidebar-foreground"
      {...props}
    >
      {/* Top Row: Brand Wordmark + Circular Sidebar Toggle Button (Goose Pic 1) */}
      <SidebarHeader className="gap-4 px-5 pt-5 pb-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            onClick={handleNavigate}
            className="flex items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground brutal-shadow-xs">
              <BookOpen className="size-5 stroke-[2.5]" aria-hidden="true" />
            </div>
            <span className="font-display text-[1.95rem] leading-none font-extrabold tracking-tight text-sidebar-foreground">
              QuizHub
            </span>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
            data-sidebar="trigger"
            className="size-11 shrink-0 rounded-full border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
          >
            <PanelLeft className="size-5 stroke-[2.25]" aria-hidden="true" />
          </Button>
        </div>

        {/* Search Pill inside Sidebar (Goose Pic 1) */}
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (isMobile) setOpenMobile(false);
            window.dispatchEvent(new CustomEvent("quick-search:open"));
          }}
          aria-label="Open search"
          aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
          className="flex h-12 w-full justify-between rounded-full border-sidebar-border bg-sidebar-accent px-5 text-[16px] font-bold text-sidebar-accent-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <span>Search</span>
          <kbd className="font-mono text-sm font-medium text-sidebar-accent-foreground/75">
            {isMac ? "⌘K" : "Ctrl K"}
          </kbd>
        </Button>
      </SidebarHeader>

      {/* Collapsible Navigation Groups (Goose Pic 1) */}
      <SidebarContent className="bg-sidebar px-4 pt-1 pb-4">
        <nav aria-label="Primary navigation" className="space-y-1.5">
          {APP_NAV_GROUPS.map((group) => {
            const open = isGroupOpen(group.id);
            return (
              <div key={group.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => handleToggleGroup(group.id)}
                  aria-expanded={open}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-[18px] font-extrabold tracking-tight text-sidebar-foreground transition-opacity hover:opacity-80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block w-3 text-[11px] leading-none text-sidebar-foreground"
                  >
                    {open ? "▾" : "▸"}
                  </span>
                  <span className="font-display">{group.label}</span>
                </button>

                {open ? (
                  <ul className="space-y-0.5 pl-1">
                    {group.items.map((item) => {
                      const active = isItemActive(pathname, item.href);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={handleNavigate}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex w-full items-center justify-between rounded-full border-2 px-3.5 py-1.5 text-[17px] leading-snug transition-colors",
                              active
                                ? "border-sidebar-border bg-sidebar-accent font-bold text-sidebar-accent-foreground brutal-shadow-xs"
                                : "border-transparent font-semibold text-sidebar-foreground/95 hover:border-sidebar-border hover:bg-brutal-yellow hover:text-sidebar-accent-foreground hover:brutal-shadow-xs",
                            )}
                          >
                            <span className="truncate">{item.label}</span>
                            {item.href === "/messages" &&
                            chatUnreadCount > 0 ? (
                              <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full border border-sidebar-border bg-brutal-yellow px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-sidebar-accent-foreground">
                                {chatUnreadCount > 99 ? "99+" : chatUnreadCount}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}

          {canSeeAdmin ? (
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => handleToggleGroup("admin")}
                aria-expanded={isGroupOpen("admin")}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-[18px] font-extrabold tracking-tight text-sidebar-foreground transition-opacity hover:opacity-80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              >
                <span
                  aria-hidden="true"
                  className="inline-block w-3 text-[11px] leading-none text-sidebar-foreground"
                >
                  {isGroupOpen("admin") ? "▾" : "▸"}
                </span>
                <span className="font-display">Administration</span>
              </button>

              {isGroupOpen("admin") ? (
                <ul className="space-y-0.5 pl-1">
                  <li>
                    {(() => {
                      const isAdminActive =
                        pathname === "/admin" || pathname.startsWith("/admin/");
                      return (
                        <Link
                          href="/admin"
                          onClick={handleNavigate}
                          aria-current={isAdminActive ? "page" : undefined}
                          className={cn(
                            "flex w-full items-center justify-between rounded-full border-2 px-3.5 py-1.5 text-[17px] leading-snug transition-colors",
                            isAdminActive
                              ? "border-sidebar-border bg-sidebar-accent font-bold text-sidebar-accent-foreground brutal-shadow-xs"
                              : "border-transparent font-semibold text-sidebar-foreground/95 hover:border-sidebar-border hover:bg-brutal-yellow hover:text-sidebar-accent-foreground hover:brutal-shadow-xs",
                          )}
                        >
                          <span className="truncate">Admin Portal</span>
                          <ArrowUpRight
                            className="size-3.5 shrink-0 opacity-75"
                            aria-hidden="true"
                          />
                        </Link>
                      );
                    })()}
                  </li>
                </ul>
              ) : null}
            </div>
          ) : null}
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
