"use client";

import { memo, useCallback, useMemo } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  BookOpen,
  Check,
  Share2,
  Sparkles,
  Users,
} from "lucide-react";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { ProfileHero } from "@/features/users/components/profile/ProfileHero";
import { ProfileMetricStrip } from "@/features/users/components/profile/ProfileMetricStrip";
import { ProfileStatsAside } from "@/features/users/components/profile/ProfileStatsAside";
import { usePublicProfilePage } from "@/features/users/hooks/use-public-profile-page";

import { QuizCard } from "@/components/primitives/QuizCard/QuizCard";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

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
    currentPlayer,
    averageScore,
    completionRate,
    bestCategory,
    mostPlayedCategory,
    quizzesTaken,
    quizzesCreated,
    createdQuizzes,
    isQuizzesLoading,
    quizzesError,
    resolvedUserId,
    bundle: profileBundle,
    isSelf,
    isLoading,
    lookupError,
  } = usePublicProfilePage({ name: identifier });

  const highestStreak = profileBundle.summary?.longestStreak ?? null;

  const joinedDate = useMemo(() => {
    const raw = profileBundle.summary?.createdAt ?? null;
    const formatted = formatShortDate(raw);
    return formatted === FORMATTED_DATE_PLACEHOLDER ? null : formatted;
  }, [profileBundle.summary?.createdAt]);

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
  const friendsCount = profileBundle.summary?.friends ?? 0;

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
        friendsCount={friendsCount}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section
          className="lg:col-span-2 space-y-4"
          aria-labelledby="profile-quizzes-heading"
        >
          <h2
            id="profile-quizzes-heading"
            className="text-lg font-bold text-foreground flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4 text-primary" aria-hidden="true" />
            Created Quizzes
          </h2>

          {resolvedUserId === null ? (
            <Card className="bg-card border-border/80 rounded-xl">
              <CardContent
                className="p-8 text-center text-muted-foreground"
                role="status"
              >
                Sign in to view{" "}
                <span className="font-mono">@{identifier}</span>&apos;s created
                quizzes.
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
                  Couldn&apos;t load created quizzes. Please try again later.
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
                  {quizzesCreatedCount === 1 ? "quiz" : "quizzes"} available.
                  Sign in to view and play!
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
