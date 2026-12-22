"use client";

import { type ReactElement, useEffect, useRef, useState } from "react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useBlockedUsers } from "@/features/social/hooks/useBlockedUsers";
import { useSocialListVisibility } from "@/features/social/hooks/useSocialListVisibility";
import { useUnblock } from "@/features/social/hooks/useUnblock";

import type { ApiError } from "@/lib/api";

import { addSocialListBreadcrumb } from "@/features/social/lib/social-telemetry";
import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import { BlockErrorBanner } from "../components/BlockErrorBanner";
import { SocialListEmptyState } from "../components/SocialListEmptyState";
import { SocialListErrorState } from "../components/SocialListErrorState";
import { PrivacyRestrictedNotice } from "../components/PrivacyRestrictedNotice";
import { SocialListRow } from "../components/SocialListRow";
import { SocialListSkeleton } from "../components/SocialListSkeleton";
import { UnblockConfirmDialog } from "../components/UnblockConfirmDialog";

const BLOCKED_NOT_FOUND_CODES = new Set<string>([
  "GLOBAL_NOT_FOUND",
  "USER_NOT_FOUND",
]);

function isPermissionDeniedError(error: ApiError | null): boolean {
  if (error === null) return false;
  if (
    typeof error.code === "string" &&
    BLOCKED_NOT_FOUND_CODES.has(error.code)
  ) {
    return true;
  }
  return error.status === 404 || error.status === 403;
}

function BlockedUserRowWithUnblock({
  userId,
  displayName,
}: {
  userId: string;
  displayName: string;
}): ReactElement {
  const toast = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const { unblock, isPending, error } = useUnblock(userId);
  const prevPendingRef = useRef(false);
  const lastErrorRef = useRef<unknown>(null);

  useEffect(() => {
    if (!error) {
      lastErrorRef.current = null;
      return;
    }
    if (lastErrorRef.current === error) return;
    lastErrorRef.current = error;
    pushErrorToast(toast, error, "Couldn't unblock user");
  }, [error, toast]);

  useEffect(() => {
    if (prevPendingRef.current && !isPending && !error) {
      toast.success("User unblocked", `Unblocked ${displayName}.`);
    }
    prevPendingRef.current = isPending;
  }, [isPending, error, displayName, toast]);
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">
        Unblock {displayName}
      </span>
      {(
        <>
          <button
            type="button"
            className="shrink-0 rounded border border-border px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            data-testid={`blocked-user-row-unblock-${userId}`}
            aria-label={`Unblock ${displayName}`}
            disabled={isPending}
            onClick={() => {
              setDialogOpen(true);
            }}
          >
            Unblock
          </button>

          <UnblockConfirmDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            onConfirm={() => {
              setDialogOpen(false);
              void unblock();
            }}
            isPending={isPending}
          />

          {error !== null && !isPending && <BlockErrorBanner error={error} />}
        </>
      )}
    </div>
  );
}

export function BlockedUsersList(): ReactElement {
  const auth = useAuthSession();
  const viewerId = auth.currentUser?.userId ?? null;
  const visibility = useSocialListVisibility(viewerId);

  const { users, isLoading, isStale, error, retry } = useBlockedUsers();
  const showUnblockAffordance = true;

  const prevFetchStateRef = useRef<"loading" | "done" | "error">(
    isLoading ? "loading" : error !== null ? "error" : "done",
  );
  useEffect(() => {
    if (!visibility.canViewBlocked) return;
    const next: "loading" | "done" | "error" = isLoading
      ? "loading"
      : error !== null
        ? "error"
        : "done";
    if (prevFetchStateRef.current === next) return;
    prevFetchStateRef.current = next;
    addSocialListBreadcrumb({
      kind: "blocked",
      targetUserId: "self",
      offset: 0,
      limit: users.length,
      total: users.length,
      status: error !== null ? error.status : 200,
      code: error !== null ? error.code : undefined,
    });
  }, [visibility.canViewBlocked, isLoading, error, users.length]);

  if (auth.isAuthenticated && auth.bootstrapState === "bootstrapping") {
    return (
      <div className={PAGE_CONTAINER_CLASS}>
        <SocialListSkeleton />
      </div>
    );
  }

  if (!visibility.canViewBlocked) {
    return (
      <div className={PAGE_CONTAINER_CLASS}>
        <PrivacyRestrictedNotice variant="not_available" resourceKind="blocked" />
      </div>
    );
  }

  if (isPermissionDeniedError(error)) {
    return (
      <div className={PAGE_CONTAINER_CLASS}>
        <PrivacyRestrictedNotice variant="not_available" resourceKind="blocked" />
      </div>
    );
  }

  if (isLoading && users.length === 0) {
    return (
      <div className={PAGE_CONTAINER_CLASS}>
        <SocialListSkeleton />
      </div>
    );
  }

  if (error !== null && users.length === 0) {
    return (
      <div className={PAGE_CONTAINER_CLASS}>
        <SocialListErrorState
          error={error}
          isStale={isStale}
          onRetry={() => {
            void retry();
          }}
        />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className={`${PAGE_CONTAINER_CLASS} space-y-6`}>
        <header className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Blocked Users
          </h1>
        </header>
        <SocialListEmptyState kind="blocked" viewerIsOwner={true} />
      </div>
    );
  }

  return (
    <section
      data-testid="blocked-users-list"
      aria-label="Blocked users"
      className={`${PAGE_CONTAINER_CLASS} space-y-6`}
    >
      <header className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
          Blocked Users
        </h1>
      </header>
      <ul className="flex flex-col gap-3">
        {users.map((blocked) => (
          <li
            key={blocked.userId}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card/60 p-3.5"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <SocialListRow
                user={blocked}
                variant="blocked"
                className="p-0 hover:bg-transparent"
              />
              <p className="text-xs text-muted-foreground">
                Blocked since {blocked.since.slice(0, 10)}
              </p>
            </div>
            {showUnblockAffordance ? (
              <div className="shrink-0">
                <BlockedUserRowWithUnblock
                  userId={blocked.userId}
                  displayName={blocked.user.displayName ?? blocked.user.userName}
                />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
