"use client";

import { useMemo } from "react";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useBlockInvalidation } from "@/features/social/hooks/useBlockInvalidation";
import { useFriendRequestInvalidation } from "@/features/social/hooks/useFriendRequestInvalidation";
import { useNotificationEventRouter } from "@/features/social/hooks/useNotificationEventRouter";
import { useReconnectReconciliation } from "@/features/social/hooks/useReconnectReconciliation";
import {
  EventDeduplicator,
  EventDeduplicatorContext,
} from "@/features/social/realtime/event-deduplicator";
import {
  EventSequenceGuard,
  EventSequenceGuardContext,
} from "@/features/social/realtime/event-sequence-guard";

import { BadgeSyncLayer } from "./BadgeSyncLayer";
import { RealtimeWsErrorToast } from "./RealtimeWsErrorToast";

import type { ReactElement, ReactNode } from "react";

export interface RealtimeSocialShellProps {
  children: ReactNode;
}

function TabScopedListeners(): null {
  useFriendRequestInvalidation();
  useBlockInvalidation();
  useNotificationEventRouter();
  useReconnectReconciliation();
  return null;
}

function UiPrimitives(): ReactElement {
  return (
    <>
      <BadgeSyncLayer />
      <RealtimeWsErrorToast />
    </>
  );
}

export function RealtimeSocialShell({
  children,
}: RealtimeSocialShellProps): ReactElement {
  const auth = useAuthSession();
  const isAuthenticated = auth.isAuthenticated && auth.currentUser !== null;

  const dedup = useMemo(() => new EventDeduplicator(), []);
  const sequenceGuard = useMemo(() => new EventSequenceGuard(), []);

  return (
    <EventDeduplicatorContext.Provider value={dedup}>
      <EventSequenceGuardContext.Provider value={sequenceGuard}>
        {isAuthenticated ? <TabScopedListeners /> : null}
        <UiPrimitives />
        {children}
      </EventSequenceGuardContext.Provider>
    </EventDeduplicatorContext.Provider>
  );
}
