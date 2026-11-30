"use client";

import { useSyncExternalStore } from "react";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { PrivacyRestrictedNotice } from "@/features/social/components/PrivacyRestrictedNotice";
import { RealtimeSocialShell } from "@/features/social/components/RealtimeSocialShell";
import { SocialFeedPage } from "@/features/social/pages/SocialFeedPage";

import { RouteGateSkeleton } from "@/components/ui/loading-states";

const subscribeNoop = () => () => {};

export function SocialFeedRouteGate(): React.ReactElement {
  const hasMounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const auth = useAuthSession();

  if (!hasMounted || (auth.isAuthenticated && auth.bootstrapState === "bootstrapping")) {
    return <RouteGateSkeleton />;
  }

  if (!auth.isAuthenticated) {
    return (
      <PrivacyRestrictedNotice variant="not_available" resourceKind="feed" />
    );
  }

  return (
    <RealtimeSocialShell>
      <SocialFeedPage />
    </RealtimeSocialShell>
  );
}

export const __testing = {
    };
