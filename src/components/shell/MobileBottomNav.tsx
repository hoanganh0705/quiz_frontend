"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Compass, Gamepad2, Home, Plus, Trophy } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import type { LucideIcon } from "lucide-react";

interface MobileNavItem {
  readonly label: string;
  readonly href: string;
  readonly icon: LucideIcon;
}

const MOBILE_NAV_ITEMS: readonly MobileNavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Explore", href: "/quizzes", icon: Compass },
  { label: "Daily", href: "/daily-challenge", icon: Trophy },
  { label: "Battles", href: "/instances", icon: Gamepad2 },
  { label: "Create", href: "/create-quiz", icon: Plus },
] as const;

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileBottomNav() {
  const pathname = usePathname() ?? "/";

  return (
    <nav
      aria-label="Mobile navigation"
      data-testid="mobile-bottom-nav"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-card pb-[env(safe-area-inset-bottom,0px)] md:hidden"
    >
      <ul className="grid grid-cols-5 items-center gap-1 px-2 py-1.5">
        {MOBILE_NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-1 text-[11px] font-bold transition-all",
                  active
                    ? "border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs -translate-y-0.5"
                    : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate leading-none">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
