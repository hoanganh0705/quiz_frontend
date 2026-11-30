"use client";

import { useSocket, NOTIFICATIONS_NAMESPACE } from "@/lib/realtime";

import {
  getRealtimeWsErrorCopy,
  mapWsErrorToRealtimeCode,
  type RealtimeWsErrorCode,
} from "@/features/social/realtime/realtime-ws-error-copy";

const AUTH_REAUTH_HREF = "/login?reason=session-expired" as const;

function isPersistentCode(code: RealtimeWsErrorCode): boolean {
  return code === "WS_AUTH_EXPIRED";
}

export function RealtimeWsErrorToast(): React.ReactElement | null {
  const { error } = useSocket(NOTIFICATIONS_NAMESPACE);

  if (error === null) {
    return null;
  }

  const code = mapWsErrorToRealtimeCode(error);
  const copy = getRealtimeWsErrorCopy(code);
  const persistent = isPersistentCode(code);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid={copy.dataTestid}
      data-persistent={persistent ? "true" : "false"}
      className="realtime-ws-error-toast mx-4 md:mx-8 lg:mx-12 mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-foreground flex flex-wrap items-center justify-between gap-2"
    >
      <div className="space-y-0.5">
        <strong className="realtime-ws-error-toast__title font-semibold block">
          {copy.title}
        </strong>
        <p className="realtime-ws-error-toast__description text-muted-foreground text-xs sm:text-sm">
          {copy.description}
        </p>
      </div>
      {copy.actionLabel !== undefined ? (
        <a
          href={AUTH_REAUTH_HREF}
          className="realtime-ws-error-toast__action text-xs font-medium text-brand hover:underline shrink-0"
        >
          {copy.actionLabel}
        </a>
      ) : null}
    </div>
  );
}
