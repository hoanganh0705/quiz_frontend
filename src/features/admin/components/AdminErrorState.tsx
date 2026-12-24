"use client";

import { RequestIdBanner } from "@/features/admin/components/RequestIdBanner";

import { ErrorState } from "@/components/ui/loading-states/ErrorState";

import { cn } from "@/shared/utils/merge-class-names";

import type { ApiError } from "@/lib/api/core/ApiError";
import type { ErrorStateVariant } from "@/components/ui/loading-states/ErrorState";

function isApiError(error: ApiError | Error): error is ApiError {
  return (
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string" &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
  );
}

export interface AdminErrorStateProps {
  error: ApiError | Error | null;
  onRetry?: () => void;
  title?: string;
  message?: string;
  retryText?: string;
  variant?: ErrorStateVariant;
  className?: string;
  "data-testid"?: string;
}

export function AdminErrorState({
  error,
  onRetry,
  title,
  message,
  retryText = "Try again",
  variant,
  className,
  "data-testid": testId,
}: AdminErrorStateProps) {
  if (error === null) return null;

  const apiError = isApiError(error) ? error : null;
  const resolvedMessage = message ?? (apiError ? undefined : error.message);

  return (
    <div
      role="alert"
      aria-live="polite"
      data-testid={testId}
      data-error-code={apiError?.code}
      className={cn("space-y-3", className)}
    >
      <ErrorState
        error={apiError}
        title={title}
        message={resolvedMessage}
        onRetry={onRetry}
        retryText={retryText}
        variant={variant}
      />
      {apiError?.requestId ? <RequestIdBanner error={apiError} /> : null}
    </div>
  );
}
