"use client";

import { useSocket, NOTIFICATIONS_NAMESPACE } from "@/lib/realtime";

import { cn } from "@/shared/utils/merge-class-names";

import type { SocketConnectionState } from "@/lib/realtime";

const AUTH_REAUTH_HREF = "/login?reason=session-expired" as const;

export interface ConnectionStatusBadgeCopy {
  label: string;

  tone: "informational" | "warning" | "error";

  href?: string;
}

export const STATUS_COPY: Record<
  SocketConnectionState,
  ConnectionStatusBadgeCopy | null
> = {
  idle: null,
  connecting: { label: "Connecting…", tone: "informational" },
  connected: null,
  reconnecting: { label: "Reconnecting…", tone: "informational" },
  disconnected: { label: "Live updates unavailable", tone: "warning" },
  auth_required: {
    label: "Sign in again to see live updates",
    tone: "error",
    href: AUTH_REAUTH_HREF,
  },
};

const TONE_CLASS_NAMES: Record<ConnectionStatusBadgeCopy["tone"], string> = {
  informational: "border-border bg-muted/60 text-muted-foreground",
  warning:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  error:
    "border-destructive/30 bg-destructive/10 text-destructive hover:underline",
};

export function shouldRenderStatusBadge(state: SocketConnectionState): boolean {
  return STATUS_COPY[state] !== null;
}

export function ConnectionStatusBadge(): React.ReactElement | null {
  const { connectionState } = useSocket(NOTIFICATIONS_NAMESPACE);

  const copy = STATUS_COPY[connectionState];
  if (copy === null) {
    return null;
  }

  const dataTestId = `connection-status-badge-${connectionState}`;
  const className = cn(
    `connection-status-badge connection-status-badge--${copy.tone}`,
    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium shrink-0",
    TONE_CLASS_NAMES[copy.tone],
  );

  if (copy.href !== undefined) {
    return (
      <a
        role="status"
        aria-live="polite"
        href={copy.href}
        className={className}
        data-testid={dataTestId}
      >
        {copy.label}
      </a>
    );
  }

  return (
    <span
      role="status"
      aria-live="polite"
      className={className}
      data-testid={dataTestId}
    >
      {copy.label}
    </span>
  );
}
