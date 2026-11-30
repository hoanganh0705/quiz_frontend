"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { getAuthToken } from "@/lib/auth/auth-cookies";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { CoinBalanceSyncLayer } from "@/features/coins/components/CoinBalanceSyncLayer";
import { RewardToast } from "@/features/coins/components/RewardToast";
import { useResetCoinStore } from "@/features/coins/store/coin-store";
import {
  useFetchCurrentUser,
  useIsUserLoading,
  useUser,
  useUserStore,
} from "@/features/users/store/user-store";

import { SidebarInset, SidebarProvider } from "@/components/ui/Sidebar";

import {
  isAuthRoute,
  isProtectedRoute,
  isShellRoute,
  LOGIN_ROUTE,
} from "@/shared/config/routes";

import { AppBreadcrumbs } from "./AppBreadcrumbs";
import { AppHeader } from "./AppHeader";
import { AppSidebar } from "./AppSidebar";
import { QuickSearch } from "./QuickSearch";
import { ShortcutsHelpModal } from "./ShortcutsHelpModal";

import type React from "react";

import "@/features/auth/lifecycle/deletion-cross-tab";

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    isAuthenticated,
    isBootstrapping: isAuthLoading,
    currentUser,
  } = useAuthSession();
  const user = useUser();
  const isUserLoading = useIsUserLoading();
  const fetchCurrentUser = useFetchCurrentUser();
  const resetCoinStore = useResetCoinStore();

  useEffect(() => {
    if (!isAuthenticated) {
      resetCoinStore();
    }
  }, [isAuthenticated, resetCoinStore]);

  useEffect(() => {
    useUserStore.persist.rehydrate();
  }, []);

  const lastSeenUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentUserId = user?.userId ?? null;
    const lastSeen = lastSeenUserIdRef.current;

    if (lastSeen === currentUserId) return;

    lastSeenUserIdRef.current = currentUserId;
    // Only clear cached queries on real session transitions (logout or account switch).
    // Initial hydration (null -> userId) MUST NOT nuke all active queries on mount.
    if (lastSeen !== null) {
      queryClient.clear();
    }
  }, [queryClient, user?.userId]);

  const attemptRef = useRef<{ count: number; lastErrorAt: number | null }>({
    count: 0,
    lastErrorAt: null,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      attemptRef.current = { count: 0, lastErrorAt: null };
      return;
    }
    if (user) return;
    if (isUserLoading) return;

    const now = Date.now();
    if (
      attemptRef.current.lastErrorAt !== null &&
      now - attemptRef.current.lastErrorAt < 30_000
    ) {
      return;
    }

    attemptRef.current.count += 1;
    void fetchCurrentUser().then(
      () => {
        attemptRef.current.lastErrorAt = null;
      },
      () => {
        attemptRef.current.lastErrorAt = Date.now();
      },
    );
    // Intentionally NOT depending on `user` reference (Zustand pushes
    // a new object on every store change). Depending on `user` would
    // re-run this effect on every internal mutation (cross-tab sync,
    // profile broadcast, etc.) and could re-trigger the fetch.
    //
    // External triggers that SHOULD re-run this effect:
    //   - `isAuthenticated` flipping true/false (login, logout)
    //   - `pathname` changing (route navigation — fresh attempt budget)
    //
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchCurrentUser, isAuthenticated, isUserLoading, pathname]);

  useEffect(() => {
    const isProtected = isProtectedRoute(pathname);
    const hasToken = !!getAuthToken();

    if (isProtected && !isAuthLoading && !isAuthenticated && !currentUser && !hasToken) {
      router.replace(`${LOGIN_ROUTE}?redirect=${encodeURIComponent(pathname ?? "/")}`);
    }
  }, [isAuthLoading, isAuthenticated, currentUser, pathname, router]);

  if (isAuthRoute(pathname) || !isShellRoute(pathname)) {
    return (
      <div id="main-content" tabIndex={-1} className="outline-none">
        {children}
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 overflow-x-clip pt-16">
        <AppHeader />
        <AppBreadcrumbs />
        <div
          id="main-content"
          tabIndex={-1}
          className="pt-1 md:pt-2 min-w-0 w-full overflow-x-clip max-w-full app-page-transition outline-none"
        >
          {children}
        </div>
      </SidebarInset>

      <QuickSearch />
      <ShortcutsHelpModal />
      <CoinBalanceSyncLayer />
      <RewardToast />
    </SidebarProvider>
  );
}
