"use client";

import { useMemo } from "react";

import {
  ApiError,
  projectWithId,
  useCursorPaginated,
  type ProjectWithId,
} from "@/lib/api";
import type { CursorPage } from "@/lib/api/use-cursor-paginated.types";
import type { QuizListItemDto } from "@/lib/api/generated/schemas";

import { QUIZ_KEYS } from "@/features/quizzes/query-keys";
import { listQuizzes } from "@/features/quizzes/services/quizzes.service";
import type { QuizFilterUrlState } from "@/features/quizzes/types/quiz-filter-params";

export interface QuizzesListResponse {
  data?: Array<QuizListItemDto & { [k: string]: unknown }>;
  meta?: {
    pagination?: {
      kind: "cursor";
      limit: number;
      nextCursor: string | null;
      hasNextPage: boolean;
    };
  };
}

export interface UseQuizzesListQuery {
  filters: QuizFilterUrlState;
  limit?: number;
}

type QuizListItemWithId = ProjectWithId<QuizListItemDto, "quizId">;

export interface UseQuizzesListResult {
  items: readonly QuizListItemWithId[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  error: ApiError | null;
  refresh: () => Promise<void>;
}

export function useQuizzesList(
  query: UseQuizzesListQuery,
): UseQuizzesListResult {
  const fetcher = useMemo(
    () =>
      async ({
        cursor,
        params,
        signal,
      }: {
        cursor: string | null;
        params: UseQuizzesListQuery;
        signal?: AbortSignal;
      }): Promise<CursorPage<QuizListItemWithId>> => {
        try {
          const result = await listQuizzes({
            cursor: cursor ?? undefined,
            limit: params.limit,
            categoryId: params.filters.categoryId,
            difficulty: toApiDifficulty(params.filters.difficulty),
            signal,
          });

          const items = result.data ?? [];
          const itemsWithId = projectWithId(items, "quizId");

          const visibleItems = itemsWithId.filter(
            (item) =>
              item.isHidden !== true && Boolean(item.publishedVersionId),
          );

          const sortedItems = params.filters.sort
            ? applyClientSort(visibleItems, params.filters.sort)
            : visibleItems;

          const pagination = result.meta?.pagination;
          return {
            items: sortedItems,
            nextCursor:
              typeof pagination?.nextCursor === "string"
                ? pagination.nextCursor
                : null,
            hasNextPage: pagination?.hasNextPage ?? false,
            limit: pagination?.limit ?? sortedItems.length,
          };
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) {
            return {
              items: [],
              nextCursor: null,
              hasNextPage: false,
              limit: 0,
            };
          }

          throw err;
        }
      },
    [],
  );

  const result = useCursorPaginated<QuizListItemWithId, UseQuizzesListQuery>({
    key: QUIZ_KEYS.list(query.filters, { limit: query.limit }),
    fetcher,
    params: query,
    paginationKind: "cursor",
  });

  return {
    items: result.items,
    isLoading: result.isLoading,
    isLoadingMore: result.isLoadingMore,
    hasMore: result.hasMore,
    loadMore: result.loadMore,
    error: result.error,
    refresh: result.refresh,
  };
}

function toApiDifficulty(
  difficulty: QuizFilterUrlState["difficulty"],
): "easy" | "medium" | "hard" | undefined {
  if (difficulty === undefined || difficulty === "all") return undefined;
  return difficulty;
}

/**
 * Client-side sort fallback. The wire shape ships the fields we need for
 * each ordering; when the API eventually accepts `sort` we'll forward the
 * value and delete this fallback. Until then this is the source of truth
 * for the visual ordering the user sees after picking a non-default sort.
 *
 * `popular` → attemptCount desc (the proxy the backend uses for the rail)
 * `trending` → recency-weighted: createdAt desc
 * `top_rated` → averageRating desc, then reviewCount desc as tiebreaker
 * `newest` → createdAt desc
 */
function applyClientSort(
  items: readonly QuizListItemWithId[],
  sort: NonNullable<QuizFilterUrlState["sort"]>,
): readonly QuizListItemWithId[] {
  const sorted = items.slice();
  const byCreatedAtDesc = (a: QuizListItemWithId, b: QuizListItemWithId) => {
    const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
    const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
    return tb - ta;
  };
  switch (sort) {
    case "popular":
      sorted.sort(
        (a, b) => b.attemptCount - a.attemptCount || byCreatedAtDesc(a, b),
      );
      break;
    case "top_rated":
      sorted.sort(
        (a, b) =>
          b.averageRating - a.averageRating ||
          b.reviewCount - a.reviewCount ||
          byCreatedAtDesc(a, b),
      );
      break;
    case "trending":
      sorted.sort(byCreatedAtDesc);
      break;
    case "newest":
      sorted.sort(byCreatedAtDesc);
      break;
  }
  return sorted;
}
