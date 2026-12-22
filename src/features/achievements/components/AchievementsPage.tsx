"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Award, History, Sparkles, Trophy } from "lucide-react";

import { AchievementHistory } from "@/features/achievements/components/AchievementHistory";
import { BadgeGallery } from "@/features/achievements/components/BadgeGallery";
import { EarnedBadgeList } from "@/features/achievements/components/EarnedBadgeList";
import {
  AchievementHistorySkeleton,
  BadgeGallerySkeleton,
  UnauthenticatedAchievementsCta,
} from "@/features/achievements/components/shared/AchievementShared";
import { useAchievementFocusRevalidation } from "@/features/achievements/hooks/useAchievementFocusRevalidation";
import { useAchievementNotificationRevalidation } from "@/features/achievements/hooks/useAchievementNotificationRevalidation";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

interface AchievementsPageProps {
  className?: string;
}

const QUERY_TAB = "tab";
type AchievementTab = "catalog" | "earned" | "history";

function parseTab(value: string | null): AchievementTab {
  if (value === "earned" || value === "history") {
    return value;
  }
  return "catalog";
}

function AchievementsTabs() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { isAuthenticated, bootstrapState } = useAuthSession();

  const showUnauthenticatedCta =
    bootstrapState !== "bootstrapping" && !isAuthenticated;

  const tabParam = searchParams?.get(QUERY_TAB) ?? null;
  const currentTab = parseTab(tabParam);
  const [activeTab, setActiveTab] = useState<AchievementTab>(currentTab);

  useEffect(() => {
    setActiveTab(currentTab);
  }, [currentTab]);

  const handleTabChange = useCallback(
    (value: string) => {
      const nextTab = parseTab(value);
      setActiveTab(nextTab);
      try {
        const params = new URLSearchParams(
          searchParams ? Array.from(searchParams.entries()) : [],
        );
        if (nextTab === "catalog") {
          params.delete(QUERY_TAB);
        } else {
          params.set(QUERY_TAB, nextTab);
        }
        const qs = params.toString();
        router.replace(qs.length > 0 ? `${pathname}?${qs}` : pathname, {
          scroll: false,
        });
      } catch {
        // Fallback for isolated test environments
      }
    },
    [searchParams, router, pathname],
  );

  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <TabsList className="bg-muted/80 p-1 inline-flex w-full max-w-full justify-start sm:w-auto sm:justify-center overflow-x-auto scrollbar-none rounded-xl gap-1 border border-border/40 backdrop-blur-xs">
          <TabsTrigger
            value="catalog"
            className="shrink-0 gap-2 rounded-lg font-medium"
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Badge Catalog</span>
          </TabsTrigger>
          <TabsTrigger
            value="earned"
            className="shrink-0 gap-2 rounded-lg font-medium"
          >
            <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>My Badges</span>
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="shrink-0 gap-2 rounded-lg font-medium"
          >
            <History className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>History</span>
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent
        value="catalog"
        forceMount
        className={activeTab === "catalog" ? "block space-y-4" : "hidden"}
      >
        <Suspense fallback={<BadgeGallerySkeleton />}>
          <BadgeGallery />
        </Suspense>
      </TabsContent>

      <TabsContent
        value="earned"
        forceMount
        className={activeTab === "earned" ? "block space-y-4" : "hidden"}
      >
        <EarnedBadgeList />
        {showUnauthenticatedCta ? (
          <UnauthenticatedAchievementsCta tab="earned" />
        ) : null}
      </TabsContent>

      <TabsContent
        value="history"
        forceMount
        className={activeTab === "history" ? "block space-y-4" : "hidden"}
      >
        <Suspense fallback={<AchievementHistorySkeleton />}>
          <AchievementHistory />
        </Suspense>
        {showUnauthenticatedCta ? (
          <UnauthenticatedAchievementsCta tab="history" />
        ) : null}
      </TabsContent>
    </Tabs>
  );
}

export function AchievementsPage({ className }: AchievementsPageProps) {
  useAchievementNotificationRevalidation();
  useAchievementFocusRevalidation();

  return (
    <main
      data-testid="achievements-page"
      className={`${PAGE_CONTAINER_CLASS} space-y-8 ${className ?? ""}`}
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand ring-1 ring-brand/20 shadow-xs">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Achievements
            </h1>
          </div>
        </div>
      </header>

      <Suspense fallback={<BadgeGallerySkeleton />}>
        <AchievementsTabs />
      </Suspense>
    </main>
  );
}
