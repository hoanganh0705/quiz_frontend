"use client";

import { useCallback, useMemo } from "react";

import { useInfiniteQuery } from "@tanstack/react-query";

import { ApiError, coerceToApiError } from "@/lib/api";
import { getQueryClient } from "@/providers/QueryProvider";

import {
  listAdminUsers,
  type AdminUserDto,
} from "@/features/admin/services/user-admin.service";

import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

import { userRoleAdminSearchKey } from "../user-role-admin-cache";

import type { UserSearchResultDto } from "../user-role-admin-types";

export const USER_SEARCH_DEBOUNCE_MS = 300;
export const USER_SEARCH_MIN_QUERY_LENGTH = 2;
const USER_SEARCH_PAGE_LIMIT = 20;

interface SearchUsersPage {
  users: UserSearchResultDto[];
  total: number;
  hasMore: boolean;
}

export interface UseUserSearchResult {
  readonly users: readonly UserSearchResultDto[];
  readonly total: number;
  readonly isLoading: boolean;
  readonly isStale: boolean;
  readonly error: ApiError | null;
  readonly loadMore: () => void;
  readonly hasMore: boolean;
  readonly refetch: () => void;
}

const FALLBACK_RESULT: UseUserSearchResult = Object.freeze({
  users: [],
  total: 0,
  isLoading: false,
  isStale: false,
  error: null,
  loadMore: () => undefined,
  hasMore: false,
  refetch: () => undefined,
});

export function useUserSearch(query: string): UseUserSearchResult {
  const normalizedQuery = query.trim().toLowerCase();

  const { debouncedValue: debouncedQuery } = useDebouncedValue(
    normalizedQuery,
    USER_SEARCH_DEBOUNCE_MS,
  );

  const isQueryValid = debouncedQuery.length >= USER_SEARCH_MIN_QUERY_LENGTH;

  const queryKey = useMemo<readonly [string, string] | readonly ["disabled"]>(
    () =>
      isQueryValid
        ? ([userRoleAdminSearchKey(debouncedQuery), debouncedQuery] as const)
        : (["disabled"] as const),
    [debouncedQuery, isQueryValid],
  );

  const queryResult = useInfiniteQuery<
    SearchUsersPage,
    ApiError,
    { pages: SearchUsersPage[]; pageParams: number[] },
    typeof queryKey,
    number
  >(
    {
      queryKey,
      initialPageParam: 1,
      queryFn: async ({ pageParam }) => {
        if (!isQueryValid) {
          return { users: [], total: 0, hasMore: false };
        }
        const response = await listAdminUsers({
          search: debouncedQuery,
          page: pageParam,
          limit: USER_SEARCH_PAGE_LIMIT,
        });
        const items = response.data ?? [];
        const total = response.meta?.pagination?.total ?? items.length;
        const hasMore =
          response.meta?.pagination?.hasMore ??
          pageParam * USER_SEARCH_PAGE_LIMIT < total;

        return {
          users: items.map((item: AdminUserDto): UserSearchResultDto => ({
            userId: item.userId,
            username: item.username,
            email: item.email,
            avatar: item.avatarUrl,
            currentRoles: item.role ? [item.role] : [],
          })),
          total,
          hasMore,
        };
      },
      getNextPageParam: (lastPage, allPages) =>
        lastPage.hasMore ? allPages.length + 1 : undefined,
      enabled: isQueryValid,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    getQueryClient(),
  );

  const users = useMemo<readonly UserSearchResultDto[]>(() => {
    if (!queryResult.data?.pages) return [];
    const seen = new Set<string>();
    const merged: UserSearchResultDto[] = [];
    for (const page of queryResult.data.pages) {
      for (const user of page.users) {
        if (!seen.has(user.userId)) {
          seen.add(user.userId);
          merged.push(user);
        }
      }
    }
    return merged;
  }, [queryResult.data]);

  const total = queryResult.data?.pages[0]?.total ?? users.length;
  const error = useMemo<ApiError | null>(
    () =>
      isQueryValid && queryResult.error
        ? coerceToApiError(queryResult.error)
        : null,
    [isQueryValid, queryResult.error],
  );

  const handleRefetch = useCallback(() => {
    if (isQueryValid) {
      void queryResult.refetch();
    }
  }, [isQueryValid, queryResult]);

  const loadMore = useCallback(() => {
    if (
      isQueryValid &&
      queryResult.hasNextPage &&
      !queryResult.isFetching &&
      !queryResult.isFetchingNextPage
    ) {
      void queryResult.fetchNextPage();
    }
  }, [isQueryValid, queryResult]);

  if (normalizedQuery.length < USER_SEARCH_MIN_QUERY_LENGTH) {
    return {
      ...FALLBACK_RESULT,
      refetch: handleRefetch,
    };
  }

  return {
    users,
    total,
    isLoading:
      isQueryValid && queryResult.isLoading && queryResult.data === undefined,
    isStale: queryResult.isFetching,
    error,
    loadMore,
    hasMore: Boolean(isQueryValid && queryResult.hasNextPage),
    refetch: handleRefetch,
  };
}
