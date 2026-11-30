"use client";

import { memo, useCallback, useMemo } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Share2,
  Sparkles,
  Users,
} from "lucide-react";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import ActivityItem from "@/features/users/components/profile/ActivityItem";
import { ProfileConnectionsList } from "@/features/users/components/profile/ProfileConnectionsList";
import { ProfileHero } from "@/features/users/components/profile/ProfileHero";
import { ProfileMetricStrip } from "@/features/users/components/profile/ProfileMetricStrip";
import { ProfileStatsAside } from "@/features/users/components/profile/ProfileStatsAside";
import { usePublicProfilePage } from "@/features/users/hooks/use-public-profile-page";

import { QuizCard } from "@/components/primitives/QuizCard/QuizCard";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";

import { LOGIN_ROUTE } from "@/shared/config/routes";
import { useClipboard } from "@/shared/hooks";
import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import {
  FORMATTED_DATE_PLACEHOLDER,
  formatShortDate,
} from "@/shared/utils/date-utils";

export interface PublicProfilePageProps {
  /** Username slug (from `/profile/[name]`) or user UUID (from `/users/[userId]`). */
  identifier: string;
}

export function PublicProfileSkeleton() {
  return (
    <main
      className={`${PAGE_CONTAINER_CLASS} space-y-6`}
      aria-busy="true"
      aria-label="Loading public profile"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-32 rounded-md" />
        <Skeleton className="h-9 w-28 rounded-md" />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Skeleton className="h-44 sm:h-52 w-full rounded-none" />
        <div className="p-6 sm:p-8 space-y-4">
          <div className="flex items-end justify-between -mt-20">
            <Skeleton className="h-28 w-28 sm:h-36 sm:w-36 rounded-2xl border-4 border-card" />
            <Skeleton className="h-10 w-28 rounded-md" />
          </div>
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72 max-w-full" />
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      </div>
    </main>
  );
}

const PublicProfilePageImpl = ({ identifier }: PublicProfilePageProps) => {
  const auth = useAuthSession();

  const {
    activeTab,
    handleTabChange,
    currentPlayer,
    averageScore,
    completionRate,
    bestCategory,
    mostPlayedCategory,
    recentActivities,
    activity,
    quizzesTaken,
    quizzesCreated,
    createdQuizzes,
    isQuizzesLoading,
    quizzesError,
    followers,
    following,
    resolvedUserId,
    bundle: profileBundle,
    isSelf,
    isLoading,
    lookupError,
  } = usePublicProfilePage({ name: identifier });

  const highestStreak = profileBundle.summary?.longestStreak ?? null;

  const joinedDate = useMemo(() => {
    const raw =
      profileBundle.summary?.createdAt ?? activity.items[0]?.at ?? null;
    const formatted = formatShortDate(raw);
    return formatted === FORMATTED_DATE_PLACEHOLDER ? null : formatted;
  }, [activity.items, profileBundle.summary?.createdAt]);

  const profileUsername =
    profileBundle.summary?.username ||
    (currentPlayer.name
      ? currentPlayer.name.replace(/\s+/g, "").toLowerCase()
      : identifier);

  const { copied, copy } = useClipboard(2000);
  const handleShare = useCallback(async () => {
    const profileUrl =
      typeof window !== "undefined" ? window.location.href : "";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${currentPlayer.name}'s Profile on QuizHub`,
          text: `Check out ${currentPlayer.name}'s profile and quizzes on QuizHub!`,
          url: profileUrl,
        });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    copy(profileUrl);
  }, [currentPlayer.name, copy]);

  if (profileBundle.notFound || lookupError?.status === 404) {
    return (
      <main
        data-testid="public-profile-page"
        className={`${PAGE_CONTAINER_CLASS} flex items-center justify-center`}
      >
        <Card className="max-w-md w-full text-center p-8 rounded-xl border-border/80 shadow-xs space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <Users className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">User Not Found</h1>
          <p className="text-muted-foreground text-sm">
            We couldn&apos;t find a user profile matching &ldquo;{identifier}
            &rdquo;. The user may have been deleted or the link might be
            incorrect.
          </p>
          <Button asChild className="rounded-md mt-2">
            <Link href="/">Back to Home</Link>
          </Button>
        </Card>
      </main>
    );
  }

  if (isLoading && !profileBundle.summary && !isSelf) {
    return <PublicProfileSkeleton />;
  }

  const quizzesCreatedCount =
    profileBundle.summary?.quizzesCreated ?? quizzesCreated;
  const quizzesPublishedCount =
    profileBundle.summary?.quizzesPublished ?? quizzesCreatedCount;
  const quizzesTakenCount = profileBundle.summary?.quizzesTaken ?? quizzesTaken;
  const followersCount =
    profileBundle.summary?.followers ?? followers.users.length;
  const followingCount =
    profileBundle.summary?.following ?? following.users.length;

  return (
    <main data-testid="public-profile-page" className={PAGE_CONTAINER_CLASS}>
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="hover:bg-accent -ml-2 gap-2 text-muted-foreground hover:text-foreground rounded-md"
        >
          <Link href="/" aria-label="Navigate back to home page">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleShare}
          className="gap-2 rounded-md border-border/80 hover:bg-accent"
          aria-label="Share profile"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-500" aria-hidden="true" />
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                Copied Link!
              </span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>Share Profile</span>
            </>
          )}
        </Button>
      </div>

      <ProfileHero
        player={currentPlayer}
        joinedDate={joinedDate}
        summary={profileBundle.summary}
        resolvedUserId={resolvedUserId}
        username={profileUsername}
        isSelf={isSelf}
      />

      <ProfileMetricStrip
        quizzesCreatedCount={quizzesCreatedCount}
        quizzesPublishedCount={quizzesPublishedCount}
        quizzesTakenCount={quizzesTakenCount}
        averageScore={averageScore}
        currentStreak={profileBundle.summary?.currentStreak ?? 0}
        highestStreak={highestStreak}
        followersCount={followersCount}
        followingCount={followingCount}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section
          className="lg:col-span-2"
          aria-labelledby="profile-tabs-heading"
        >
          <h2 id="profile-tabs-heading" className="sr-only">
            {currentPlayer.name}&apos;s Profile Content
          </h2>
          <Tabs
            value={activeTab}
            onValueChange={handleTabChange}
            className="w-full"
          >
            <TabsList
              className="bg-card border border-border/80 p-1 rounded-xl w-full justify-start overflow-x-auto flex-nowrap scrollbar-none h-auto gap-1"
              aria-label="Profile sections"
            >
              <TabsTrigger
                value="activity"
                className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs transition-all"
              >
                Activity
              </TabsTrigger>
              <TabsTrigger
                value="created"
                className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs transition-all"
              >
                Created Quizzes
              </TabsTrigger>
              <TabsTrigger
                value="followers"
                className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs transition-all"
              >
                Followers
              </TabsTrigger>
              <TabsTrigger
                value="following"
                className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs transition-all"
              >
                Following
              </TabsTrigger>
            </TabsList>

            <TabsContent value="activity" className="space-y-6 mt-6">
              {resolvedUserId === null ? (
                <Card className="bg-card border-border/80 rounded-xl">
                  <CardContent className="p-8 text-center" role="status">
                    <Users
                      className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3"
                      aria-hidden="true"
                    />
                    <p className="text-muted-foreground text-sm">
                      Sign in to view{" "}
                      <span className="font-mono font-medium text-foreground">
                        @{identifier}
                      </span>
                      &apos;s activity timeline.
                    </p>
                  </CardContent>
                </Card>
              ) : recentActivities.length === 0 ? (
                <Card className="bg-card border-border/80 rounded-xl">
                  <CardContent className="p-8 text-center" role="status">
                    <Clock
                      className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3"
                      aria-hidden="true"
                    />
                    <p className="text-foreground font-medium mb-1">
                      No Recent Activity
                    </p>
                    <p className="text-muted-foreground text-sm">
                      This player hasn&apos;t generated any recent activity
                      events yet.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div
                  className="space-y-3"
                  role="list"
                  aria-label="Recent activities"
                >
                  {recentActivities.map((act, index) => (
                    <ActivityItem
                      key={`${act.title}-${index}`}
                      icon={act.icon}
                      title={act.title}
                      date={act.date}
                    />
                  ))}
                </div>
              )}

              {createdQuizzes.length > 0 ? (
                <div className="pt-4 border-t border-border/60">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                      <BookOpen
                        className="w-4 h-4 text-primary"
                        aria-hidden="true"
                      />
                      Featured Quizzes by {currentPlayer.name}
                    </h3>
                    {createdQuizzes.length > 2 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTabChange("created")}
                        className="text-xs text-primary hover:text-primary/80 gap-1 rounded-md"
                      >
                        <span>View all ({quizzesCreatedCount})</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {createdQuizzes.slice(0, 2).map((quiz) => (
                      <QuizCard key={quiz.quizId} quiz={quiz} />
                    ))}
                  </div>
                </div>
              ) : null}
            </TabsContent>

            <TabsContent value="created" className="space-y-4 mt-6">
              {resolvedUserId === null ? (
                <Card className="bg-card border-border/80 rounded-xl">
                  <CardContent
                    className="p-8 text-center text-muted-foreground"
                    role="status"
                  >
                    Sign in to view{" "}
                    <span className="font-mono">@{identifier}</span>&apos;s
                    created quizzes.
                  </CardContent>
                </Card>
              ) : isQuizzesLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Card
                      key={i}
                      className="p-4 rounded-xl animate-pulse space-y-3"
                    >
                      <div className="h-32 bg-muted rounded-lg" />
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                    </Card>
                  ))}
                </div>
              ) : quizzesError ? (
                <Card className="bg-card border-border/80 rounded-xl">
                  <CardContent
                    className="p-8 text-center text-muted-foreground"
                    role="status"
                  >
                    <p>
                      Couldn&apos;t load created quizzes. Please try again
                      later.
                    </p>
                  </CardContent>
                </Card>
              ) : !auth.isAuthenticated &&
                quizzesCreatedCount > 0 &&
                createdQuizzes.length === 0 ? (
                <Card className="bg-card border-border/80 rounded-xl">
                  <CardContent className="p-12 text-center" role="status">
                    <BookOpen
                      className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold text-foreground mb-1">
                      Sign in to view {currentPlayer.name}&apos;s quizzes
                    </h3>
                    <p className="text-muted-foreground text-sm max-w-sm mx-auto mb-4">
                      {quizzesCreatedCount}{" "}
                      {quizzesCreatedCount === 1 ? "quiz" : "quizzes"}{" "}
                      available. Sign in to view and play!
                    </p>
                    <Button
                      asChild
                      className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-md"
                    >
                      <Link href={LOGIN_ROUTE}>Sign In</Link>
                    </Button>
                  </CardContent>
                </Card>
              ) : createdQuizzes.length === 0 ? (
                <Card className="bg-card border-border/80 rounded-xl">
                  <CardContent className="p-12 text-center" role="status">
                    <BookOpen
                      className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold text-foreground mb-1">
                      No Created Quizzes
                    </h3>
                    <p className="text-muted-foreground text-sm max-w-sm mx-auto mb-4">
                      {isSelf
                        ? "You haven't created any quizzes yet. Share your knowledge with the QuizHub community!"
                        : "This player hasn't published any quizzes yet."}
                    </p>
                    {isSelf ? (
                      <Button
                        asChild
                        className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-md"
                      >
                        <Link href="/create-quiz">
                          <Sparkles className="w-4 h-4" aria-hidden="true" />
                          Create First Quiz
                        </Link>
                      </Button>
                    ) : null}
                  </CardContent>
                </Card>
              ) : (
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  role="list"
                  aria-label="Created quizzes"
                >
                  {createdQuizzes.map((quiz) => (
                    <QuizCard key={quiz.quizId} quiz={quiz} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="followers" className="space-y-4 mt-6">
              <ProfileConnectionsList
                kind="followers"
                resolvedUserId={resolvedUserId}
                routeName={identifier}
                playerName={currentPlayer.name}
                isAuthenticated={auth.isAuthenticated}
                totalCount={followersCount}
                users={followers.users}
                isLoading={followers.isLoading}
                error={followers.error}
              />
            </TabsContent>

            <TabsContent value="following" className="space-y-4 mt-6">
              <ProfileConnectionsList
                kind="following"
                resolvedUserId={resolvedUserId}
                routeName={identifier}
                playerName={currentPlayer.name}
                isAuthenticated={auth.isAuthenticated}
                totalCount={followingCount}
                users={following.users}
                isLoading={following.isLoading}
                error={following.error}
              />
            </TabsContent>
          </Tabs>
        </section>

        <ProfileStatsAside
          completionRate={completionRate}
          bestCategory={bestCategory}
          mostPlayedCategory={mostPlayedCategory}
        />
      </div>
    </main>
  );
};

export const PublicProfilePage = memo(PublicProfilePageImpl);
export default PublicProfilePage;
