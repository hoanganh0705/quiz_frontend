"use client";

import { ErrorState } from "@/components/ui/loading-states/ErrorState";

import type { ApiError } from "@/lib/api/core/ApiError";

interface NotificationErrorStateProps {
  error: ApiError | null;
  onRetry?: () => void;
  className?: string;
}

export function NotificationErrorState({
  error,
  onRetry,
  className,
}: NotificationErrorStateProps) {
  return (
    <ErrorState
      error={error}
      onRetry={onRetry}
      className={className}
      data-testid="notification-error-state"
    />
  );
}
