"use client";

import { Users } from "lucide-react";

import { BlockedContentGate } from "@/features/social/components/BlockedContentGate";
import { MutualListSkeleton } from "@/features/social/components/MutualListSkeleton";
import { PrivacyRestrictedNotice } from "@/features/social/components/PrivacyRestrictedNotice";
import { SocialListRow } from "@/features/social/components/SocialListRow";
import { SocialUserListShell } from "@/features/social/components/SocialUserListShell";
import { useMutualFriends } from "@/features/social/hooks/useMutualFriends";

import { ErrorState } from "@/components/ui/loading-states/ErrorState";

import type { ReactElement } from "react";
import type { PrivacyRestrictedNoticeVariant } from "@/features/social/components/PrivacyRestrictedNotice";
import type {
  SocialMutualDto,
  SocialUserSummaryDto,
} from "@/features/social/types";

interface MutualFriendsListProps {
  targetUserId: string;
}

function toPrivacyVariant(visibility: string): PrivacyRestrictedNoticeVariant {
  if (visibility === "private") return "friends_only";
  return "not_available";
}

export function MutualFriendsList({
  targetUserId,
}: MutualFriendsListProps): ReactElement {
  const {
    items,
    total,
    visibility,
    isLoading,
    error,
    hasMore,
    loadMore,
    retry,
  } = useMutualFriends(targetUserId);

  if (visibility !== "visible") {
    return (
      <PrivacyRestrictedNotice
        variant={toPrivacyVariant(visibility)}
        resourceKind="friends"
      />
    );
  }

  return (
    <SocialUserListShell
      itemCount={items.length}
      isLoading={isLoading}
      error={error}
      skeleton={<MutualListSkeleton />}
      errorFallback={
        error !== null ? (
          <div
            role="alert"
            aria-live="polite"
            data-testid="mutual-error-state"
            data-error-code={error.code ?? "unknown"}
          >
            <ErrorState
              error={error}
              onRetry={() => {
                void retry();
              }}
              retryText="Try again"
            />
          </div>
        ) : undefined
      }
      empty={{
        icon: Users,
        title: "No mutual friends",
        description: "You don't share any friends with this user yet.",
        testId: "mutual-empty-state-friends",
      }}
      emptyWrapperProps={{
        role: "status",
        "aria-live": "polite",
        "data-variant": "friends",
      }}
      listTestId="mutual-friends-list"
      ariaLabel="Mutual friends"
      listDataAttributes={{
        "data-target-user-id": targetUserId,
        "data-total": total,
      }}
      header={<h1 className="text-lg font-semibold">Mutual friends</h1>}
      wrapList={(list) => (
        <BlockedContentGate targetUserId={targetUserId}>
          {list}
        </BlockedContentGate>
      )}
      hasMore={hasMore}
      onLoadMore={loadMore}
      loadMoreTestId="mutual-friends-list-load-more"
    >
      <ul className="flex flex-col gap-1">
        {items.map((item: SocialMutualDto) => (
          <li
            key={item.id}
            data-testid="mutual-friends-list-row"
            data-mutual-id={item.id}
            data-user-id={item.user.userId}
          >
            <SocialListRow
              user={item.user as SocialUserSummaryDto}
              variant="summary"
            />
          </li>
        ))}
      </ul>
    </SocialUserListShell>
  );
}
