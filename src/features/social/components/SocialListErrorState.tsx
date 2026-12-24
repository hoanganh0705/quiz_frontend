"use client";

import { ErrorState } from "@/components/ui/loading-states/ErrorState";

import type { ReactElement } from "react";
import type { ApiError } from "@/lib/api";

interface SocialListErrorStateProps {
  error: ApiError | null;
  isStale: boolean;
  onRetry: () => void;
  copyOverride?: { title: string; body: string };
}

const OVERRIDES: Partial<Record<string, { title: string; body: string }>> = {
  USER_NOT_FOUND: {
    title: "This account is no longer available",
    body: "We couldn't find this user. They may have been removed.",
  },
  SOCIAL_FRIEND_LIST_FORBIDDEN: {
    title: "Not available",
    body: "This user's friends list isn't available to you.",
  },
};

export function SocialListErrorState({
  error,
  isStale,
  onRetry,
  copyOverride,
}: SocialListErrorStateProps): ReactElement {
  const override = copyOverride ?? (error ? OVERRIDES[error.code] : undefined);

  return (
    <div
      role="alert"
      aria-live="polite"
      data-testid="social-list-error-state"
      data-is-stale={isStale ? "true" : "false"}
      data-error-code={error?.code ?? "unknown"}
    >
      {isStale && (
        <p
          data-testid="social-list-error-state-stale-marker"
          className="mb-2 text-center text-xs text-muted-foreground"
        >
          The list below may be out of date.
        </p>
      )}
      <ErrorState
        error={error}
        title={override?.title}
        message={override?.body}
        onRetry={onRetry}
        retryText="Try again"
      />
    </div>
  );
}
