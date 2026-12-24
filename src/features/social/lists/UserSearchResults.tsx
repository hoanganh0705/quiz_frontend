"use client";

import { useUserSearch } from "@/features/social/hooks/useUserSearch";

import {
  SearchEmptyState,
  SearchErrorState,
  SearchResultSkeleton,
} from "@/shared/ui/search";

import { BlockedContentGate } from "../components/BlockedContentGate";
import { SearchRateLimitNotice } from "../components/SearchRateLimitNotice";
import { SocialListRow } from "../components/SocialListRow";
import { SocialSearchInput } from "../components/SocialSearchInput";
import { SocialUserListShell } from "../components/SocialUserListShell";
import { UserSearchResultWindow } from "../components/UserSearchResultWindow";
import {
  SEARCH_MAX_QUERY_LENGTH,
  SEARCH_MIN_QUERY_LENGTH,
} from "../discovery-invariants";

import type { ReactElement } from "react";
import type { SearchableUserDto } from "@/lib/api/generated/schemas";
import type { SocialUserSummaryDto } from "../types";

const RATE_LIMIT_CODES = new Set<string>([
  "GLOBAL_RATE_LIMITED",
  "SOCIAL_SEARCH_RATE_LIMITED",
]);

function toSocialUserSummary(item: SearchableUserDto): SocialUserSummaryDto {
  const displayName =
    typeof item.displayName === "string" ? item.displayName : null;
  const avatarUrl = typeof item.avatarUrl === "string" ? item.avatarUrl : null;

  return {
    id: item.userId,
    userId: item.userId,
    userName: item.username,
    displayName,
    avatarUrl,
    isPrivate: false,
    createdAt: "",
  };
}

interface UserSearchResultsProps {
  query: string;
  onQueryChange: (next: string) => void;
}

export function UserSearchResults({
  query,
  onQueryChange,
}: UserSearchResultsProps): ReactElement {
  const { items, isLoading, hasMore, loadMore, error, rateLimitedUntil } =
    useUserSearch(query);

  const trimmedQuery = query.trim();
  const isTooShort = trimmedQuery.length < SEARCH_MIN_QUERY_LENGTH;
  const isTooLong = trimmedQuery.length > SEARCH_MAX_QUERY_LENGTH;

  const cooldownSeconds =
    rateLimitedUntil !== null
      ? Math.max(0, Math.ceil((rateLimitedUntil - Date.now()) / 1000))
      : null;

  const renderRow = ({
    user,
  }: {
    user: SocialUserSummaryDto;
    index: number;
  }) => (
    <BlockedContentGate targetUserId={user.userId}>
      <SocialListRow user={user} variant="summary" />
    </BlockedContentGate>
  );

  let body: ReactElement;
  if (error !== null && RATE_LIMIT_CODES.has(error.code as string)) {
    body = (
      <SearchRateLimitNotice
        cooldownSeconds={cooldownSeconds}
        surface="social-search-page"
      />
    );
  } else if (isTooShort) {
    body = <SearchEmptyState kind="query-too-short" query={query} />;
  } else if (isTooLong) {
    body = <SearchEmptyState kind="no-results" query={query} />;
  } else {
    const socialItems: readonly SocialUserSummaryDto[] =
      items.map(toSocialUserSummary);
    body = (
      <SocialUserListShell
        itemCount={items.length}
        isLoading={isLoading}
        error={error}
        skeleton={<SearchResultSkeleton kind="search" />}
        errorFallback={
          <SearchErrorState
            errorCode={
              (error?.code as "GLOBAL_INTERNAL_ERROR") ??
              "GLOBAL_INTERNAL_ERROR"
            }
          />
        }
        emptyFallback={<SearchEmptyState kind="no-results" query={query} />}
        listTestId="user-search-results"
        ariaLabel="Search results"
        hasMore={hasMore}
        onLoadMore={loadMore}
        loadMoreTestId="user-search-load-more"
      >
        <UserSearchResultWindow items={socialItems} row={renderRow} />
      </SocialUserListShell>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <SocialSearchInput
        value={query}
        onChange={onQueryChange}
        cooldownSeconds={cooldownSeconds}
        ariaLabel="Search players by username or display name"
        surface="social-search-page"
      />
      {body}
    </div>
  );
}
