import { getUsers } from "@/lib/api";

import type {
  QuizListItemDto,
  UserActivityItemDto,
  UserControllerGetMyRanking200,
  UserControllerListMyActivityParams,
  UserRankingResponseDto,
} from "@/lib/api/generated/schemas";

export type {
  UserControllerListMyActivityParams,
  UserControllerListUserQuizzesParams,
  UserRankingResponseDto,
} from "@/lib/api/generated/schemas";

export type ListMyActivityResult = {
  data?: UserActivityItemDto[];
  meta?: {
    pagination?: {
      kind: "cursor";
      limit: number;
      nextCursor: string | null;
      hasNextPage: boolean;
    };
  };
};

export async function listMyActivity(
  params?: UserControllerListMyActivityParams,
): Promise<ListMyActivityResult> {
  const sdk = getUsers();
  const response = await sdk.userControllerListMyActivity(params);
  return response as ListMyActivityResult;
}

export async function getMyRanking(): Promise<UserRankingResponseDto> {
  const sdk = getUsers();
  const response =
    (await sdk.userControllerGetMyRanking()) as UserControllerGetMyRanking200;
  return response.data as unknown as UserRankingResponseDto;
}

export type GetMyAnalyticsResult = {
  xpTotal?: number;
  quizzesCompleted?: number;
  averageScore?: number;
  totalTimeSpentMinutes?: number;
  currentStreak?: number;
  longestStreak?: number;
  tournamentsPlayed?: number;
  tournamentsWon?: number;
};

export interface ListUserQuizzesResult {
  data?: QuizListItemDto[];
  meta?: {
    pagination?: {
      kind: "cursor";
      limit: number;
      nextCursor: string | null;
      hasNextPage: boolean;
    };
  };
}

export interface ListUserQuizzesParams {
  cursor?: string;
  limit?: number;
  status?: "draft" | "published";
}

export async function listUserQuizzes(
  userId: string,
  params?: ListUserQuizzesParams,
): Promise<ListUserQuizzesResult> {
  const sdk = getUsers();
  const forwarded: Record<string, unknown> = {};
  if (params?.cursor !== undefined) forwarded.cursor = params.cursor;
  if (params?.limit !== undefined) forwarded.limit = params.limit;
  if (params?.status !== undefined) forwarded.status = params.status;
  const response = await sdk.userControllerListUserQuizzes(
    userId,
    forwarded as Parameters<typeof sdk.userControllerListUserQuizzes>[1],
  );
  return response as ListUserQuizzesResult;
}

export interface CreatorQuizAnalytics {
  userId: string;
  totalQuizzes: number;
  draftQuizzes: number;
  publishedQuizzes: number;
  totalAttempts: number;
  uniquePlayers: number;
  averageScore: number;
  averageRating: number;
  totalBookmarks: number;
  totalReviews: number;
  lastUpdated: string;
}

export async function getUserQuizAnalytics(
  userId: string,
): Promise<CreatorQuizAnalytics | null> {
  const sdk = getUsers();
  const envelope = await sdk.userControllerGetUserQuizAnalytics(userId);
  const data = (envelope as { data?: CreatorQuizAnalytics }).data;
  return data ?? null;
}

export async function getMyAnalytics(): Promise<GetMyAnalyticsResult> {
  const sdk = getUsers();
  const response = await sdk.userControllerGetMyAnalytics();
  const envelope = response as unknown as {
    data?: Record<string, unknown> & {
      summary?: {
        totalAttempts?: number;
        completedQuizzes?: number;
        averageScore?: number;
      };
    };
    summary?: {
      totalAttempts?: number;
      completedQuizzes?: number;
      averageScore?: number;
    };
  } & GetMyAnalyticsResult;

  const payload = envelope?.data ?? envelope;
  const summary = payload?.summary;

  return {
    xpTotal:
      typeof payload?.xpTotal === "number" ? payload.xpTotal : undefined,
    quizzesCompleted:
      typeof payload?.quizzesCompleted === "number"
        ? payload.quizzesCompleted
        : typeof summary?.completedQuizzes === "number"
          ? summary.completedQuizzes
          : undefined,
    averageScore:
      typeof payload?.averageScore === "number"
        ? payload.averageScore
        : typeof summary?.averageScore === "number"
          ? summary.averageScore
          : undefined,
    totalTimeSpentMinutes:
      typeof payload?.totalTimeSpentMinutes === "number"
        ? payload.totalTimeSpentMinutes
        : undefined,
    currentStreak:
      typeof payload?.currentStreak === "number"
        ? payload.currentStreak
        : undefined,
    longestStreak:
      typeof payload?.longestStreak === "number"
        ? payload.longestStreak
        : undefined,
    tournamentsPlayed:
      typeof payload?.tournamentsPlayed === "number"
        ? payload.tournamentsPlayed
        : undefined,
    tournamentsWon:
      typeof payload?.tournamentsWon === "number"
        ? payload.tournamentsWon
        : undefined,
  };
}
