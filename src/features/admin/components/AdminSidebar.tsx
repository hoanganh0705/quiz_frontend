"use client";

import Link from "next/link";

import { ChevronLeft, PanelLeft, Shield } from "lucide-react";

import { AdminNav } from "@/features/admin/components/AdminNav";

import { Button } from "@/components/ui/Button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/Sidebar";

import type * as React from "react";

export function AdminSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { toggleSidebar, isMobile, setOpenMobile } = useSidebar();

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
      {/* Top Row: Admin Brand + Circular Goose Toggle Button */}
      <SidebarHeader className="gap-3 px-5 pt-5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/admin"
            onClick={handleNavigate}
            className="flex items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-sidebar-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
              <Shield className="size-5 stroke-[2.5]" aria-hidden="true" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-[1.75rem] font-extrabold tracking-tight text-sidebar-foreground">
                Admin
              </span>
              <span className="text-sm font-bold text-sidebar-foreground/75 mt-0.5">
                QuizHub Studio
              </span>
            </div>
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
      </SidebarHeader>

      {/* Permission-derived nav — driven by useAdminNav */}
      <SidebarContent className="bg-sidebar px-4 pt-1 pb-4 overflow-y-auto overflow-x-hidden">
        <AdminNav />
      </SidebarContent>

      {/* Footer: Back to App pill */}
      <SidebarFooter className="bg-sidebar px-4 pt-2 pb-5">
        <Link
          href="/"
          onClick={handleNavigate}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-sidebar-border bg-sidebar-accent px-4 text-[16px] font-extrabold text-sidebar-accent-foreground brutal-shadow-xs transition-colors hover:bg-brutal-yellow"
        >
          <ChevronLeft className="size-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
          <span className="truncate">Back to App</span>
        </Link>
      </SidebarFooter>
    </Sidebar>
  );
}
