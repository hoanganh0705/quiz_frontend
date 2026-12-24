"use client";

import { useEffect, useRef } from "react";

import { Users } from "lucide-react";

import { useFriends } from "@/features/social/hooks/useFriends";
import { useSocialListLifecycleReset } from "@/features/social/hooks/useSocialListLifecycleReset";
import { useSocialListUrlState } from "@/features/social/hooks/useSocialListUrlState";
import { useSocialListVisibility } from "@/features/social/hooks/useSocialListVisibility";
import { addSocialListBreadcrumb } from "@/features/social/lib/social-telemetry";

import { PrivacyRestrictedNotice } from "../components/PrivacyRestrictedNotice";
import { SocialListRow } from "../components/SocialListRow";
import { SocialUserListShell } from "../components/SocialUserListShell";

import type { ReactElement } from "react";
import type { ApiError } from "@/lib/api";

interface FriendsListProps {
  targetUserId: string;
  viewerIsOwner: boolean;
}

const FRIENDS_LIST_FORBIDDEN_CODES = new Set<string>([
  "SOCIAL_FRIEND_LIST_FORBIDDEN",
  "GLOBAL_FORBIDDEN",
]);

function isForbiddenError(error: ApiError | null): boolean {
  if (error === null) return false;
  if (
    typeof error.code === "string" &&
    FRIENDS_LIST_FORBIDDEN_CODES.has(error.code)
  ) {
    return true;
  }
  return error.status === 403;
}

export function FriendsList({
  targetUserId,
  viewerIsOwner,
}: FriendsListProps): ReactElement {
  const visibility = useSocialListVisibility(targetUserId);

  const urlState = useSocialListUrlState(targetUserId);
  const { reset } = urlState;

  useSocialListLifecycleReset({ targetUserId, reset });

  const { users, isLoading, isStale, hasMore, loadMore, error, retry } =
    useFriends(targetUserId);

  const prevFetchStateRef = useRef<"loading" | "done" | "error">(
    isLoading ? "loading" : error !== null ? "error" : "done",
  );
  useEffect(() => {
    if (!visibility.canViewFriends) return;
    const next: "loading" | "done" | "error" = isLoading
      ? "loading"
      : error !== null
        ? "error"
        : "done";
    if (prevFetchStateRef.current === next) return;
    prevFetchStateRef.current = next;
    addSocialListBreadcrumb({
      kind: "friends",
      targetUserId,
      offset: urlState.cursor !== null ? Number(urlState.cursor) : 0,
      limit: urlState.limit,
      total: users.length,
      status: error !== null ? error.status : 200,
      code: error !== null ? error.code : undefined,
    });
  }, [
    visibility.canViewFriends,
    isLoading,
    error,
    targetUserId,
    urlState.cursor,
    urlState.limit,
    users.length,
  ]);

  if (!visibility.canViewFriends || isForbiddenError(error)) {
    return (
      <PrivacyRestrictedNotice variant="friends_only" resourceKind="friends" />
    );
  }

  return (
    <SocialUserListShell
      itemCount={users.length}
      isLoading={isLoading}
      isStale={isStale}
      error={error}
      onRetry={() => {
        void retry();
      }}
      empty={{
        icon: Users,
        title: "No friends yet",
        description:
          "Send a friend request to start building your friends list.",
        testId: "social-list-empty-state-friends",
      }}
      emptyWrapperProps={{
        role: "status",
        "data-viewer-is-owner": viewerIsOwner ? "true" : "false",
      }}
      listTestId="friends-list"
      ariaLabel="Friends"
      hasMore={hasMore}
      onLoadMore={loadMore}
      loadMoreTestId="friends-list-load-more"
    >
      <ul className="flex flex-col gap-1">
        {users.map((user) => (
          <li key={user.userId}>
            <SocialListRow user={user} variant="summary" />
          </li>
        ))}
      </ul>
    </SocialUserListShell>
  );
}
