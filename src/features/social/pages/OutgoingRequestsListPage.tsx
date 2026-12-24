"use client";

import { useState } from "react";

import { Send } from "lucide-react";

import { FriendRequestCancelDialog } from "@/features/social/components/FriendRequestCancelDialog";
import { FriendRequestItem } from "@/features/social/components/FriendRequestItem";
import { FriendRequestSkeleton } from "@/features/social/components/FriendRequestSkeleton";
import { SocialUserListShell } from "@/features/social/components/SocialUserListShell";
import { useOutgoingRequests } from "@/features/social/hooks/useOutgoingRequests";

import { Button } from "@/components/ui/Button";

import type { ReactElement } from "react";

export interface OutgoingRequestsListPageProps {
  readonly currentUserId?: string | null;
}

export function OutgoingRequestsListPage({}: OutgoingRequestsListPageProps): ReactElement {
  const { requests, isLoading, error, retry } = useOutgoingRequests();

  const [openCancelForId, setOpenCancelForId] = useState<string | null>(null);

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
      loadingTestId="outgoing-requests-page-loading"
      loadingClassName="p-2"
      errorTestId="outgoing-requests-page-error"
      errorClassName="p-2"
      emptyTestId="outgoing-requests-page-empty"
      emptyClassName="p-6"
      empty={{
        icon: Send,
        title: "No outgoing requests",
        description:
          "Friend requests you send will show up here until the recipient responds.",
        testId: "friend-request-empty-state-outgoing",
      }}
      as="div"
      listTestId="outgoing-requests-page"
      listClassName="flex flex-col gap-2 p-4"
      header={
        <header>
          <h1 className="text-lg font-semibold">Outgoing requests</h1>
          <p className="text-sm text-muted-foreground">
            {requests.length} pending{" "}
            {requests.length === 1 ? "request" : "requests"}
          </p>
        </header>
      }
    >
      <ul role="list" className="flex flex-col gap-1">
        {requests.map((request) => {
          const recipientLabel =
            request.addressee?.userName || request.addresseeId;
          return (
            <li key={request.id}>
              <FriendRequestItem request={request} direction="outgoing">
                {(ctx) => (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setOpenCancelForId(ctx.friendshipId)}
                      data-testid="outgoing-requests-cancel"
                      aria-label={`Cancel request to ${recipientLabel}`}
                    >
                      Cancel
                    </Button>
                    <FriendRequestCancelDialog
                      open={openCancelForId === ctx.friendshipId}
                      onOpenChange={(nextOpen) => {
                        if (!nextOpen) setOpenCancelForId(null);
                      }}
                      friendshipId={ctx.friendshipId}
                      targetUserId={ctx.targetUserId}
                    />
                  </>
                )}
              </FriendRequestItem>
            </li>
          );
        })}
      </ul>
    </SocialUserListShell>
  );
}
