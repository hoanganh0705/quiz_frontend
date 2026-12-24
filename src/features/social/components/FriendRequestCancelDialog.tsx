"use client";

import { useEffect, useRef } from "react";

import { useToast } from "@/providers/ToastProvider";

import { useCancelFriendRequest } from "@/features/social/hooks/useCancelFriendRequest";
import { getFriendRequestErrorCopy } from "@/features/social/utils/social-copy";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/AlertDialog";
import { InlineError } from "@/components/ui/loading-states/ErrorState";
import { LoadingSpinner } from "@/components/ui/loading-states/LoadingSpinner";

export interface FriendRequestCancelDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly friendshipId: string | null;
  readonly targetUserId: string;
}

export function FriendRequestCancelDialog({
  open,
  onOpenChange,
  friendshipId,
  targetUserId,
}: FriendRequestCancelDialogProps): React.JSX.Element | null {
  const toast = useToast();
  const prevPendingRef = useRef(false);
  const { cancel, isPending, error, alreadyCancelled } =
    useCancelFriendRequest(targetUserId);

  useEffect(() => {
    if (prevPendingRef.current && !isPending && error === null) {
      toast.info("Friend request cancelled");
    }
    prevPendingRef.current = isPending;
  }, [isPending, error, toast]);

  if (typeof friendshipId !== "string" || friendshipId.length === 0) {
    return null;
  }

  if (alreadyCancelled && open) {
    onOpenChange(false);
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) return;
    onOpenChange(nextOpen);
  };

  const handleConfirm = () => {
    if (isPending) return;
    cancel(friendshipId);
  };

  const errorCopy = error !== null ? getFriendRequestErrorCopy(error) : null;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent data-testid="confirm-dialog.cancel-friend-request">
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel friend request?</AlertDialogTitle>
          <AlertDialogDescription>
            The recipient will no longer see this request in their incoming
            list. They will not be notified that you cancelled. This action
            cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {errorCopy !== null && (
          <div
            role="alert"
            aria-live="polite"
            data-testid={errorCopy.dataTestid}
            data-error-code={error ?? undefined}
            className="mt-2"
          >
            <InlineError
              message={`${errorCopy.title}: ${errorCopy.description}`}
              onRetry={errorCopy.actionLabel ? handleConfirm : undefined}
            />
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            Keep request
          </AlertDialogCancel>

          {isPending ? (
            <LoadingSpinner
              size="sm"
              variant="secondary"
              text="Cancelling…"
              aria-label="Cancelling friend request"
            />
          ) : (
            <AlertDialogAction onClick={handleConfirm}>
              Cancel request
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
