"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useFollowers } from "@/features/social/hooks/useFollowers";
import { useFollowing } from "@/features/social/hooks/useFollowing";
import { useUserActivity } from "@/features/social/hooks/useUserActivity";
import { useUserProfileBundle } from "@/features/users/hooks/use-user-profile-bundle";
import { useUserByUsername } from "@/features/users/hooks/useUserByUsername";
import { useUserQuizzes } from "@/features/users/hooks/useUserQuizzes";
import { getActivityIcon } from "@/features/users/lib/activity-type-icon";

import { formatShortDate } from "@/shared/utils/date-utils";

import type { SocialActivityItemDto } from "@/features/social/types";
import type { UseUserProfileBundleResult } from "@/features/users/hooks/use-user-profile-bundle";
import type { Player } from "@/features/users/types";
import type { ApiError, ProjectWithId } from "@/lib/api";
import type { QuizListItemDto } from "@/lib/api/generated/schemas";

export interface ActivityItemData {
  icon: React.ReactNode;
  title: string;
  date: string;
}

type QuizListItemWithId = ProjectWithId<QuizListItemDto, "quizId">;

export interface UsePublicProfilePageResult {
  activeTab: string;
  handleTabChange: (value: string) => void;
  currentPlayer: Player;
  bundle: UseUserProfileBundleResult;

  averageScore: number;
  completionRate: number | null;
  bestCategory: string;
  mostPlayedCategory: string;

  resolvedUserId: string | null;

  recentActivities: ActivityItemData[];
  activity: ReturnType<typeof useUserActivity>;

  quizzesTaken: number;
  quizzesCreated: number;
  createdQuizzes: readonly QuizListItemWithId[];
  isQuizzesLoading: boolean;
  quizzesError: ApiError | null;

  followers: ReturnType<typeof useFollowers>;
  following: ReturnType<typeof useFollowing>;

  isSelf: boolean;
  isLookingUp: boolean;
  isLoading: boolean;
  lookupError: ApiError | null;
}

function toActivityItem(activity: SocialActivityItemDto): ActivityItemData {
  const date = formatShortDate(activity.at);
  const payload = activity.payload as
    | {
        quizTitle?: string;
        score?: number;
        tournamentName?: string;
        rank?: number;
      }
    | undefined;

  let title = "Activity";
  if (activity.type === "quiz_completed") {
    const quizTitle = payload?.quizTitle ?? "a quiz";
    const score =
      payload?.score !== undefined ? `${payload.score}%` : "a score";
    title = `Completed '${quizTitle}' with a score of ${score}`;
  } else if (
    activity.type === "tournament_completed" ||
    activity.type === "tournament_won"
  ) {
    const tournamentName = payload?.tournamentName ?? "a tournament";
    const rank = payload?.rank !== undefined ? ` (#${payload.rank})` : "";
    title = `Tournament: ${tournamentName}${rank}`;
  } else if (activity.type === "badge_earned") {
    title = "Earned a new badge";
  }

  return {
    icon: getActivityIcon(activity.type),
    title,
    date,
  };
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMPTY_SUBSCRIBE = () => () => {};
const GET_CLIENT_SNAPSHOT = () => true;
const GET_SERVER_SNAPSHOT = () => false;

const EMPTY_PLAYER: Player = {
  id: "guest",
  rank: 0,
  avatarUrl: undefined,
  name: "Player",
  streak: 0,
  score: 0,
  level: 1,
  levelString: undefined,
  followers: "0",
  following: "0",
};

export function usePublicProfilePage(params: {
  name: string;
}): UsePublicProfilePageResult {
  const [activeTab, setActiveTab] = useState("activity");
  const auth = useAuthSession();
  const viewer = auth.currentUser;
  const viewerUserId = viewer?.userId ?? null;
  const viewerUsername = viewer?.username ?? "";

  const isHydrated = useSyncExternalStore(
    EMPTY_SUBSCRIBE,
    GET_CLIENT_SNAPSHOT,
    GET_SERVER_SNAPSHOT,
  );

  const isUuid = useMemo(
    () => Boolean(params.name && UUID_REGEX.test(params.name)),
    [params.name],
  );

  const isSelfByParam = useMemo(() => {
    if (!isHydrated || !viewerUserId || !params.name) return false;
    if (isUuid) {
      return viewerUserId.toLowerCase() === params.name.toLowerCase();
    }
    if (!viewerUsername) return false;
    return viewerUsername.toLowerCase() === params.name.toLowerCase();
  }, [isHydrated, viewerUserId, viewerUsername, params.name, isUuid]);

  const shouldLookupByUsername = Boolean(
    params.name && !isUuid && !isSelfByParam,
  );
  const {
    userId: lookedUpUserId,
    isLoading: isLookingUp,
    error: lookupError,
  } = useUserByUsername(params.name, shouldLookupByUsername);

  const resolvedUserId = useMemo(() => {
    if (isUuid) return params.name;
    if (isSelfByParam) return viewerUserId;
    return lookedUpUserId;
  }, [isUuid, params.name, isSelfByParam, viewerUserId, lookedUpUserId]);

  const isSelf = useMemo(() => {
    if (!isHydrated || !auth.isAuthenticated || !viewerUserId || !resolvedUserId) {
      return false;
    }
    return viewerUserId.toLowerCase() === resolvedUserId.toLowerCase();
  }, [isHydrated, auth.isAuthenticated, viewerUserId, resolvedUserId]);

  const profileBundle = useUserProfileBundle(resolvedUserId);

  const currentPlayer: Player = useMemo(() => {
    if (profileBundle.summary) {
      const summary = profileBundle.summary;
      return {
        id: summary.userId,
        rank: 0,
        avatarUrl: summary.avatarUrl ?? undefined,
        name: summary.displayName ?? summary.username ?? "Player",
        streak: summary.currentStreak,
        score: summary.xpTotal,
        level: summary.level,
        levelString:
          summary.levelTitleLocalised ??
          (typeof summary.level === "number"
            ? `Level ${summary.level}`
            : undefined),
        followers:
          summary.followers !== undefined
            ? summary.followers.toLocaleString()
            : undefined,
        following:
          summary.following !== undefined
            ? summary.following.toLocaleString()
            : undefined,
      };
    }

    if (isSelf && viewer) {
      return {
        id: viewer.userId,
        rank: 0,
        avatarUrl: viewer.avatarUrl ?? undefined,
        name: viewer.displayName ?? viewer.username ?? viewer.email ?? "Player",
        streak: viewer.currentStreak,
        score: viewer.xpTotal,
        level: 1,
        levelString: undefined,
        followers: "0",
        following: "0",
      };
    }

    return EMPTY_PLAYER;
  }, [isSelf, viewer, profileBundle.summary]);

  const bundleAnalytics = profileBundle.analytics;
  const averageScore = bundleAnalytics?.summary?.averageScore ?? 0;

  const completionRate = useMemo(() => {
    const summary = bundleAnalytics?.summary;
    if (
      summary &&
      typeof summary.totalAttempts === "number" &&
      summary.totalAttempts > 0 &&
      typeof summary.completedQuizzes === "number"
    ) {
      return Math.min(
        100,
        Math.round((summary.completedQuizzes / summary.totalAttempts) * 100),
      );
    }
    return null;
  }, [bundleAnalytics]);

  const bestCategory = bundleAnalytics?.favoriteCategory?.name ?? "—";
  const mostPlayedCategory = bundleAnalytics?.favoriteTag?.name ?? "—";

  const activity = useUserActivity(resolvedUserId);
  const rawActivities = useMemo(() => {
    if (activity.items.length > 0) return activity.items;
    return (
      (profileBundle.recentActivity as unknown as SocialActivityItemDto[]) ?? []
    );
  }, [activity.items, profileBundle.recentActivity]);

  const recentActivities: ActivityItemData[] = useMemo(
    () => rawActivities.slice(0, 5).map(toActivityItem),
    [rawActivities],
  );

  const createdQuizzesQuery = useUserQuizzes(resolvedUserId, {
    status: "published",
    limit: 12,
  });

  const quizzesCreatedCount =
    profileBundle.summary?.quizzesCreated ?? createdQuizzesQuery.items.length;
  const quizzesTakenCount = profileBundle.summary?.quizzesTaken ?? 0;

  const followers = useFollowers(resolvedUserId);
  const following = useFollowing(resolvedUserId);

  const followersSummary = useMemo(() => {
    if (profileBundle.summary?.followers !== undefined) {
      return profileBundle.summary.followers.toLocaleString();
    }
    return followers.users.length > 0
      ? followers.users.length.toLocaleString()
      : (currentPlayer.followers ?? "0");
  }, [profileBundle.summary?.followers, followers.users.length, currentPlayer.followers]);

  const followingSummary = useMemo(() => {
    if (profileBundle.summary?.following !== undefined) {
      return profileBundle.summary.following.toLocaleString();
    }
    return following.users.length > 0
      ? following.users.length.toLocaleString()
      : (currentPlayer.following ?? "0");
  }, [profileBundle.summary?.following, following.users.length, currentPlayer.following]);

  const currentPlayerHydrated: Player = useMemo(
    () => ({
      ...currentPlayer,
      followers: followersSummary,
      following: followingSummary,
    }),
    [currentPlayer, followersSummary, followingSummary],
  );

  const handleTabChange = useCallback((value: string) => {
    setActiveTab(value);
  }, []);

  return {
    activeTab,
    handleTabChange,
    currentPlayer: currentPlayerHydrated,
    bundle: profileBundle,
    averageScore,
    completionRate,
    bestCategory,
    mostPlayedCategory,
    resolvedUserId,
    recentActivities,
    activity,
    quizzesTaken: quizzesTakenCount,
    quizzesCreated: quizzesCreatedCount,
    createdQuizzes: createdQuizzesQuery.items,
    isQuizzesLoading: createdQuizzesQuery.isLoading,
    quizzesError: createdQuizzesQuery.error ?? null,
    followers,
    following,
    isSelf,
    isLookingUp,
    isLoading: isLookingUp || profileBundle.isLoading,
    lookupError,
  };
}
