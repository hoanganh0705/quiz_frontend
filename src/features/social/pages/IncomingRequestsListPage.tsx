"use client";

import { useCallback } from "react";

import { Inbox } from "lucide-react";

import { useToast } from "@/providers/ToastProvider";

import { FriendRequestItem } from "@/features/social/components/FriendRequestItem";
import { FriendRequestSkeleton } from "@/features/social/components/FriendRequestSkeleton";
import { SocialUserListShell } from "@/features/social/components/SocialUserListShell";
import { useIncomingRequests } from "@/features/social/hooks/useIncomingRequests";
import { useRespondFriendRequest } from "@/features/social/hooks/useRespondFriendRequest";

import { Button } from "@/components/ui/Button";

import type { ReactElement } from "react";

export interface IncomingRequestsListPageProps {
  readonly currentUserId?: string | null;
}

function IncomingRowActions({
  friendshipId,
  targetUserId,
  requesterLabel,
}: {
  friendshipId: string;
  targetUserId: string;
  requesterLabel: string;
}): ReactElement {
  const toast = useToast();
  const { respond, isPending } = useRespondFriendRequest(targetUserId, {
    assumeCanRespond: true,
  });

  const handleAccept = useCallback(async () => {
    const ok = await respond({ friendshipId, action: "accept" });
    if (ok) {
      toast.success(
        "Friend request accepted",
        `You are now friends with ${requesterLabel}.`,
      );
    } else {
      toast.error(
        "Unable to accept request",
        "Please try again in a moment.",
      );
    }
  }, [friendshipId, requesterLabel, respond, toast]);

  const handleDecline = useCallback(async () => {
    const ok = await respond({ friendshipId, action: "decline" });
    if (ok) {
      toast.info(
        "Request declined",
        `Friend request from ${requesterLabel} has been declined.`,
      );
    } else {
      toast.error(
        "Unable to decline request",
        "Please try again in a moment.",
      );
    }
  }, [friendshipId, requesterLabel, respond, toast]);

  return (
    <>
      <Button
        type="button"
        size="sm"
        onClick={handleAccept}
        disabled={isPending}
        data-testid="incoming-requests-accept"
        aria-label={`Accept request from ${requesterLabel}`}
      >
        Accept
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={handleDecline}
        disabled={isPending}
        data-testid="incoming-requests-decline"
        aria-label={`Decline request from ${requesterLabel}`}
      >
        Decline
      </Button>
    </>
  );
}

export function IncomingRequestsListPage(
  _props: IncomingRequestsListPageProps,
): ReactElement {
  const { requests, isLoading, error, retry } = useIncomingRequests();

  return (
    <SocialUserListShell
      itemCount={requests.length}
      isLoading={isLoading}
      error={error}
      errorDisplay="always"
      onRetry={() => {
        void retry();
      }}
      skeleton={<FriendRequestSkeleton count={5} />}
      loadingTestId="incoming-requests-page-loading"
      loadingClassName="p-2"
      errorTestId="incoming-requests-page-error"
      errorClassName="p-2"
      emptyTestId="incoming-requests-page-empty"
      emptyClassName="p-6"
      empty={{
        icon: Inbox,
        title: "No incoming requests",
        description:
          "When someone sends you a friend request, it'll show up here.",
        testId: "friend-request-empty-state-incoming",
      }}
      as="div"
      listTestId="incoming-requests-page"
      listClassName="flex flex-col gap-2 p-4"
      header={
        <header>
          <h1 className="text-lg font-semibold">Incoming requests</h1>
          <p className="text-sm text-muted-foreground">
            {requests.length} pending{" "}
            {requests.length === 1 ? "request" : "requests"}
          </p>
        </header>
      }
    >
      <ul role="list" className="flex flex-col gap-1">
        {requests.map((request) => (
          <li key={request.id}>
            <FriendRequestItem request={request} direction="incoming">
              {(ctx) => (
                <IncomingRowActions
                  friendshipId={ctx.friendshipId}
                  targetUserId={ctx.targetUserId}
                  requesterLabel={
                    request.requester.userName || request.requesterId
                  }
                />
              )}
            </FriendRequestItem>
          </li>
        ))}
      </ul>
    </SocialUserListShell>
  );
}
