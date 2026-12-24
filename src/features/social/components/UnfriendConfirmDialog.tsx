"use client";

import { useUnfriend } from "@/features/social/hooks/useUnfriend";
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

export interface UnfriendConfirmDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly targetUserId: string | null;
}

export function UnfriendConfirmDialog({
  open,
  onOpenChange,
  targetUserId,
}: UnfriendConfirmDialogProps): React.JSX.Element | null {
  const { unfriend, isPending, error, alreadyNotFriends } =
    useUnfriend(targetUserId);

  if (typeof targetUserId !== "string" || targetUserId.length === 0) {
    return null;
  }

  if (alreadyNotFriends && open) {
    onOpenChange(false);
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) return;
    onOpenChange(nextOpen);
  };

  const handleConfirm = () => {
    if (isPending) return;
    unfriend();
  };

  const errorCopy = error !== null ? getFriendRequestErrorCopy(error) : null;

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent data-testid="confirm-dialog.unfriend">
        <AlertDialogHeader>
          <AlertDialogTitle>Unfriend?</AlertDialogTitle>
          <AlertDialogDescription>
            Unfriending does not cancel a pending friend request. Cancel any
            pending request separately. This user will no longer see your
            friend-only content. This action cannot be undone.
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
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>

          {isPending ? (
            <LoadingSpinner
              size="sm"
              variant="secondary"
              text="Unfriending…"
              aria-label="Unfriending"
            />
          ) : (
            <AlertDialogAction onClick={handleConfirm}>
              Unfriend
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
