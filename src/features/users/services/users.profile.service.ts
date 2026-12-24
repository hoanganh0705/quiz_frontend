import {
  userControllerListMyActivity,
  userControllerListUserQuizzes,
} from "@/lib/api/generated/hooks/users/users";

import type {
  QuizListItemDto,
  UserActivityItemDto,
  UserControllerListMyActivityParams,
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
  const response = await userControllerListMyActivity(params);
  return response as ListMyActivityResult;
}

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
  const forwarded: Record<string, unknown> = {};
  if (params?.cursor !== undefined) forwarded.cursor = params.cursor;
  if (params?.limit !== undefined) forwarded.limit = params.limit;
  if (params?.status !== undefined) forwarded.status = params.status;
  const response = await userControllerListUserQuizzes(
    userId,
    forwarded as Parameters<typeof userControllerListUserQuizzes>[1],
  );
  return response as ListUserQuizzesResult;
}
