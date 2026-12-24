"use client";

import { ErrorState } from "@/components/ui/loading-states/ErrorState";

import type { ApiError } from "@/lib/api";

interface InstanceErrorStateProps {
  error: ApiError | null;
  onRetry?: () => void;
  className?: string;
}

export function InstanceErrorState({
  error,
  onRetry,
  className,
}: InstanceErrorStateProps) {
  return (
    <ErrorState
      error={error}
      onRetry={onRetry}
      className={className}
      data-testid="instance-error-state"
    />
  );
}
