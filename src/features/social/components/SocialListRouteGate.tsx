"use client";

import { useSyncExternalStore } from "react";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { BlockedUsersList } from "@/features/social/lists/BlockedUsersList";
import { FriendsList } from "@/features/social/lists/FriendsList";

import { RouteGateSkeleton } from "@/components/ui/loading-states";

import { PrivacyRestrictedNotice } from "./PrivacyRestrictedNotice";
import { SocialListPlaceholder } from "./SocialListPlaceholder";

import type { SocialListKind } from "./SocialListPlaceholder";

const subscribeNoop = () => () => {};

interface SocialListRouteGateProps {
  kind: SocialListKind;
  targetUserId?: string | null;
  requireAuth?: boolean;
}

export function SocialListRouteGate(
  props: SocialListRouteGateProps,
): React.ReactElement {
  const { kind, targetUserId, requireAuth = false } = props;
  const hasMounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const { isAuthenticated, isBootstrapping, currentUser } = useAuthSession();
  if (requireAuth && (!hasMounted || isBootstrapping)) {
    return <RouteGateSkeleton />;
  }
  if (requireAuth && !isAuthenticated) {
    return (
      <PrivacyRestrictedNotice variant="not_available" resourceKind={kind} />
    );
  }

  if (kind === "blocked") {
    return <BlockedUsersList />;
  }
  if (targetUserId === null || targetUserId === undefined) {
    return (
      <SocialListPlaceholder
        kind={kind}
        {...(targetUserId !== undefined ? { targetUserId } : {})}
      />
    );
  }
  const currentUserId =
    (currentUser as { id?: string; userId?: string } | null)?.id ??
    (currentUser as { userId?: string } | null)?.userId ??
    null;
  const viewerIsOwner =
    currentUserId !== null && currentUserId === targetUserId;

  return (
    <FriendsList targetUserId={targetUserId} viewerIsOwner={viewerIsOwner} />
  );
}
