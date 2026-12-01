"use client";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { FriendLeaderboardPage } from "@/features/social/lists/FriendLeaderboardPage";

import { PrivacyRestrictedNotice } from "./PrivacyRestrictedNotice";

import type { AnalyticsKind } from "@/features/social/types/analytics";

interface AnalyticsRouteGateProps {
  kind: AnalyticsKind;
  targetUserId?: string | null;
  requireAuth?: boolean;
}

export function AnalyticsRouteGate(
  props: AnalyticsRouteGateProps,
): React.ReactElement {
  const { kind, targetUserId, requireAuth = false } = props;
  const { isAuthenticated } = useAuthState();

  void kind;
  void targetUserId;

  if (requireAuth && !isAuthenticated) {
    return (
      <PrivacyRestrictedNotice variant="not_available" resourceKind="blocked" />
    );
  }

  return <FriendLeaderboardPage />;
}
