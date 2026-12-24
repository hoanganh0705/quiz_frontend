"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";

import {
  Bookmark,
  ChevronDown,
  History,
  LogOut,
  Receipt,
  Search,
  Settings,
  Shield,
  User as UserIcon,
} from "lucide-react";

import { useToast } from "@/providers/ToastProvider";

import { useAdminRole } from "@/features/admin/hooks/useAdminRole";
import { useAuthState } from "@/features/auth/hooks";
import { logout } from "@/features/auth/services/auth.service";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { useClearUser, useUser } from "@/features/users/store/user-store";
import { VipAvatarRing, VipBadge, useVipStatus } from "@/features/vip";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { SidebarTrigger, useSidebar } from "@/components/ui/Sidebar";

import { env } from "@/shared/config/env";
import { LOGIN_ROUTE } from "@/shared/config/routes";
import { useAsyncAction, useIsMobile } from "@/shared/hooks";
import { useAppLanguage } from "@/shared/hooks/use-app-language";

import { ModeToggle } from "./ModeToggle";

function useIsMac() {
  return useSyncExternalStore(
    () => () => {},
    () => /Mac|iPod|iPhone|iPad/.test(navigator.platform),
    () => false,
  );
}

export function AppHeader() {
  const { state } = useSidebar();
  const isMobile = useIsMobile();
  const { t } = useAppLanguage();
  const { isAuthenticated, setAuthenticated } = useAuthState();
  const router = useRouter();
  const toast = useToast();
  const user = useUser();
  const clearUser = useClearUser();
  const { data: vipStatus } = useVipStatus({ enabled: isAuthenticated });
  const isVip = Boolean(user?.isVip || vipStatus?.isVip);
  const isMac = useIsMac();
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof document === "undefined") return;

    const root = document.documentElement;
    const syncHeight = () => {
      const height = Math.round(el.getBoundingClientRect().height);
      root.style.setProperty("--app-header-height", `${height}px`);
    };

    syncHeight();

    if (typeof ResizeObserver === "undefined") {
      return () => {
        root.style.removeProperty("--app-header-height");
      };
    }

    const observer = new ResizeObserver(syncHeight);
    observer.observe(el);

    return () => {
      observer.disconnect();
      root.style.removeProperty("--app-header-height");
    };
  }, [isAuthenticated]);

  const { isLoading: isAdminLoading, permissions, role } = useAdminRole();
  const canSeeAdmin = !isAdminLoading && permissions.length > 0;
  const isAdmin = role === "admin" || role === "super_admin";
  const isModerator = role === "moderator";

  const avatarLabel = useMemo(() => {
    const value = user?.displayName || user?.username || user?.email || "User";
    const parts = value.trim().split(" ");
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }, [user]);

  const userDisplayName = useMemo(() => {
    return user?.displayName || user?.username || user?.email || "Account";
  }, [user]);

  const userEmail = user?.email;
  const userAvatarUrl = user?.avatarUrl;

  const { execute: handleLogout, isLoading: isLoggingOut } = useAsyncAction(
    async () => {
      let serverLogoutFailed = false;
      try {
        await logout();
      } catch {
        serverLogoutFailed = true;
      } finally {
        setAuthenticated(false);
        clearUser();
        if (serverLogoutFailed) {
          toast.warning(
            "Signed out locally",
            "We couldn't reach the server to revoke your session, but you've been signed out on this device.",
          );
        } else {
          toast.success("Signed out", "You have been signed out.");
        }
        router.replace(LOGIN_ROUTE);
      }
    },
  );

  const isDesktopSidebarOpen = isMobile === false && state === "expanded";
  const sidebarWidth = isDesktopSidebarOpen ? "18.5rem" : "0";

  if (isAuthenticated === undefined) {
    return (
      <header
        ref={headerRef}
        className="fixed top-0 z-50 h-[72px] flex items-center
                   bg-background border-b-2 border-border px-4 sm:px-6
                   transition-all duration-200"
        style={{ left: sidebarWidth, right: 0 }}
        aria-hidden="true"
      />
    );
  }

  return (
    <header
      ref={headerRef}
      className="fixed top-0 z-50 h-[72px] flex items-center
                 bg-background border-b-2 border-border px-4 sm:px-6
                 transition-all duration-200"
      style={{ left: sidebarWidth, right: 0 }}
    >
      {/* When sidebar is closed (or on mobile), show ONLY the circular toggle button on the left (Goose Pic 2) */}
      {!isDesktopSidebarOpen ? (
        <div className="flex items-center gap-2.5">
          <SidebarTrigger
            className="size-11 rounded-full border-2 border-border bg-card text-foreground brutal-shadow-xs brutal-press hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
            aria-label="Toggle sidebar"
          />
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("quick-search:open"))
            }
            aria-label={t("openSearch", "Open search")}
            className="size-11 rounded-full sm:hidden"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      {!isDesktopSidebarOpen ? <div className="w-3 sm:w-4" /> : null}

      <div className="hidden sm:flex items-center gap-2 flex-1 min-w-0 max-w-sm sm:max-w-md lg:max-w-lg">
        {!isDesktopSidebarOpen ? (
          <div className="relative flex-1 min-w-0">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                window.dispatchEvent(new CustomEvent("quick-search:open"))
              }
              aria-label={t("openSearch", "Open search")}
              aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
              className="group flex h-11 w-full justify-start gap-2.5 rounded-full px-4 text-[15px] font-medium text-muted-foreground hover:text-foreground"
              data-testid="header-search-trigger"
            >
              <Search
                className="h-4 w-4 shrink-0 text-foreground"
                aria-hidden="true"
              />
              <span className="truncate">
                {t("searchPlaceholder", "Search quizzes, categories, creators…")}
              </span>
              <kbd className="ml-auto hidden md:inline-flex items-center gap-0.5 rounded-full border-2 border-border bg-brutal-yellow-soft px-2.5 py-0.5 font-mono text-xs font-bold text-foreground">
                {isMac ? "⌘K" : "Ctrl K"}
              </kbd>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="w-4 sm:w-4 flex-1" />

      <div className="flex items-center gap-2 sm:gap-2 md:gap-3 shrink-0">
        <NotificationBell />
        <div>
          <ModeToggle />
        </div>

        {isAuthenticated ? (
          <div className="relative z-[55]">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="default"
                  className="group flex h-11 items-center gap-2 rounded-full border-2 border-border bg-card px-2 py-1 text-foreground brutal-shadow-xs brutal-press hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Open user menu"
                >
                  <VipAvatarRing isVip={isVip} size="sm">
                    <Avatar className="h-7 w-7 shrink-0">
                      {userAvatarUrl ? (
                        <AvatarImage src={userAvatarUrl} alt={userDisplayName} />
                      ) : null}
                      <AvatarFallback className="bg-brand/15 text-brand font-semibold text-xs border border-brand/20 transition-colors">
                        {avatarLabel}
                      </AvatarFallback>
                    </Avatar>
                  </VipAvatarRing>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-64 z-[60]"
              >
                <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                  <div className="flex items-center gap-3">
                    <VipAvatarRing
                      isVip={isVip}
                      size="sm"
                      gapClassName="bg-popover"
                    >
                      <Avatar className="h-9 w-9 shrink-0 ring-1 ring-border/60">
                        {userAvatarUrl ? (
                          <AvatarImage
                            src={userAvatarUrl}
                            alt={userDisplayName}
                          />
                        ) : null}
                        <AvatarFallback className="bg-brand/15 text-brand font-semibold text-xs">
                          {avatarLabel}
                        </AvatarFallback>
                      </Avatar>
                    </VipAvatarRing>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-semibold leading-tight text-foreground">
                          {userDisplayName}
                        </p>
                        {isVip ? <VipBadge /> : null}
                        {/* Role badges for admin/moderator */}
                        {isAdmin && (
                          <Badge
                            variant="destructive"
                            className="text-[10px] px-1.5 py-0 h-4 font-medium shrink-0"
                          >
                            Admin
                          </Badge>
                        )}
                        {isModerator && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-1.5 py-0 h-4 font-medium bg-warning text-warning-foreground shrink-0"
                          >
                            Mod
                          </Badge>
                        )}
                      </div>
                      {userEmail ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {userEmail}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <DropdownMenuItem asChild>
                  <Link
                    href="/my-profile"
                    className="flex items-center gap-2.5"
                  >
                    <UserIcon className="h-4 w-4" />
                    <span>My profile</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link href="/bookmarks" className="flex items-center gap-2.5">
                    <Bookmark className="h-4 w-4" />
                    <span>Saved Quizzes</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link
                    href="/quiz-history"
                    className="flex items-center gap-2.5"
                  >
                    <History className="h-4 w-4" />
                    <span>Quiz History</span>
                  </Link>
                </DropdownMenuItem>

                {env.paymentsEnabled && (
                  <DropdownMenuItem asChild>
                    <Link href="/payments" className="flex items-center gap-2.5">
                      <Receipt className="h-4 w-4" />
                      <span>My Orders</span>
                    </Link>
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center gap-2.5">
                    <Settings className="h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>

                {canSeeAdmin && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin" className="flex items-center gap-2.5">
                      <Shield className="h-4 w-4" />
                      <span>Admin Console</span>
                    </Link>
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  variant="destructive"
                  className="flex items-center gap-2.5"
                  onSelect={(event) => {
                    event.preventDefault();
                    void handleLogout();
                  }}
                  disabled={isLoggingOut}
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isLoggingOut ? "Signing out…" : "Logout"}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <Button
            asChild
            size="sm"
            variant="secondary"
            className="rounded-full px-4"
          >
            <Link href={LOGIN_ROUTE}>Sign in</Link>
          </Button>
        )}
      </div>
    </header>
  );
}
