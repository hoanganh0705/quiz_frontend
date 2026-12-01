"use client";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { PrivacyRestrictedNotice } from "@/features/social/components/PrivacyRestrictedNotice";
import { MutualFriendsList } from "@/features/social/lists/MutualFriendsList";

import type { MutualPreviewKind } from "@/features/social/components/MutualPreview";

export type MutualsRouteKind = Extract<MutualPreviewKind, "friends">;

interface MutualsRouteGateProps {
  kind: MutualsRouteKind;
  targetUserId: string;
}

export function MutualsRouteGate(
  props: MutualsRouteGateProps,
): React.ReactElement {
  const { targetUserId } = props;

  const { isAuthenticated } = useAuthState();

  if (!isAuthenticated) {
    return (
      <PrivacyRestrictedNotice
        variant="not_available"
        resourceKind="mutual-friends"
      />
    );
  }

  return <MutualFriendsList targetUserId={targetUserId} />;
}
