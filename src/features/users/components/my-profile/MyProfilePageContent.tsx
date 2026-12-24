"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowLeft, Pencil } from "lucide-react";

import { ActivityTimeline } from "@/features/users/components/my-profile/ActivityTimeline";
import { ProfileHeader } from "@/features/users/components/my-profile/ProfileHeader";
import { QuickActions } from "@/features/users/components/my-profile/QuickActions";
import { QuickStatsSidebar } from "@/features/users/components/my-profile/QuickStatsSidebar";
import { AchievementsTab } from "@/features/users/components/my-profile/tabs/AchievementsTab";
import { OverviewTab } from "@/features/users/components/my-profile/tabs/OverviewTab";
import { QuizzesTab } from "@/features/users/components/my-profile/tabs/QuizzesTab";
import { ReportedReviewsTab } from "@/features/users/components/my-profile/tabs/ReportedReviewsTab";
import { StatisticsTab } from "@/features/users/components/my-profile/tabs/StatisticsTab";
import { useMyProfileBundlePage } from "@/features/users/hooks/use-my-profile-page-bundle";

import { Button } from "@/components/ui/Button";
import {
  ProfileHeaderSkeleton,
  StatsCardSkeleton,
} from "@/components/ui/loading-states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

export function MyProfilePageContent() {
  const router = useRouter();
  const {
    activeTab,
    setActiveTab,
    currentUser,
    isLoading,
    me: meData,
    summary,
    joinedAt,
    currentLevelXP,
    nextLevelXP,
    levelProgress,
  } = useMyProfileBundlePage();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const tabParam = new URLSearchParams(window.location.search).get("tab");
    if (tabParam === "edit") {
      router.replace("/settings?tab=account");
    }
  }, [router]);

  if (!currentUser) {
    if (isLoading) {
      return (
        <main className={`${PAGE_CONTAINER_CLASS} space-y-8`}>
          <ProfileHeaderSkeleton />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <StatsCardSkeleton key={i} />
            ))}
          </div>
        </main>
      );
    }

    return (
      <main
        className={`${PAGE_CONTAINER_CLASS} flex items-center justify-center`}
      >
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Profile unavailable
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in to view your profile and stats.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className={`${PAGE_CONTAINER_CLASS} space-y-6`}>
      {/* Top Actions */}
      <div className="flex items-center justify-between gap-3">
        <Button size="sm" variant="outline" className="rounded-full" asChild>
          <Link href="/" aria-label="Back to home page">
            <ArrowLeft className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Back to Home
          </Link>
        </Button>
        <Button size="sm" variant="outline" className="rounded-full" asChild>
          <Link href="/settings?tab=account">
            <Pencil className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Edit Profile
          </Link>
        </Button>
      </div>

      {/* Profile Header */}
      <ProfileHeader
        user={
          meData ?? {
            userId: currentUser.id,
            username: currentUser.name,
            email: "",
            xpTotal: 0,
            currentStreak: 0,
            longestStreak: 0,
            isVip: false,
            settings: {
              emailNotifications: true,
              pushNotifications: true,
              leaderboardVisible: true,
            },
            createdAt: joinedAt ?? new Date().toISOString(),
            updatedAt: joinedAt ?? new Date().toISOString(),
          }
        }
        summary={summary}
        joinedAt={joinedAt}
      />

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-6 lg:gap-8 items-start">
        {/* Left Column - Tabs */}
        <div className="min-w-0">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList
              className="h-auto w-fit max-w-full flex-wrap justify-start gap-1.5 rounded-2xl border-2 border-border bg-card p-1.5 brutal-shadow-xs"
              role="tablist"
              aria-label="Profile sections"
            >
              <TabsTrigger
                value="overview"
                className="flex-none rounded-xl px-4 py-2 text-[15px] font-bold text-muted-foreground hover:text-foreground data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="activity"
                className="flex-none rounded-xl px-4 py-2 text-[15px] font-bold text-muted-foreground hover:text-foreground data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                Activity
              </TabsTrigger>
              <TabsTrigger
                value="quizzes"
                className="flex-none rounded-xl px-4 py-2 text-[15px] font-bold text-muted-foreground hover:text-foreground data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                My Quizzes
              </TabsTrigger>
              <TabsTrigger
                value="achievements"
                className="flex-none rounded-xl px-4 py-2 text-[15px] font-bold text-muted-foreground hover:text-foreground data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                Achievements
              </TabsTrigger>
              <TabsTrigger
                value="stats"
                className="flex-none rounded-xl px-4 py-2 text-[15px] font-bold text-muted-foreground hover:text-foreground data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                Statistics
              </TabsTrigger>
              <TabsTrigger
                value="reports"
                className="flex-none rounded-xl px-4 py-2 text-[15px] font-bold text-muted-foreground hover:text-foreground data-[state=active]:border-border data-[state=active]:bg-brutal-yellow data-[state=active]:text-sidebar-accent-foreground data-[state=active]:brutal-shadow-xs"
              >
                Reports
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview">
              <OverviewTab
                level={currentUser.level ?? 1}
                currentLevelXP={currentLevelXP}
                nextLevelXP={nextLevelXP}
                levelProgress={levelProgress}
              />
            </TabsContent>

            {/* Activity Tab */}
            <TabsContent value="activity" className="space-y-4 mt-6">
              <ActivityTimeline />
            </TabsContent>

            {/* My Quizzes Tab */}
            <TabsContent value="quizzes">
              <QuizzesTab />
            </TabsContent>

            {/* Achievements Tab */}
            <TabsContent value="achievements">
              <AchievementsTab
                refreshInterval={
                  activeTab === "achievements" ? 60000 : undefined
                }
              />
            </TabsContent>

            {/* Statistics Tab */}
            <TabsContent value="stats">
              <StatisticsTab />
            </TabsContent>

            {/* Reports Tab */}
            <TabsContent value="reports">
              <ReportedReviewsTab />
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column - Sidebar */}
        <div className="min-w-0 space-y-6">
          {activeTab !== "stats" ? <QuickStatsSidebar /> : null}
          <QuickActions />
        </div>
      </div>
    </main>
  );
}
