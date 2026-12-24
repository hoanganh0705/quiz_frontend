"use client";

import { RouteErrorView } from "@/components/shell/RouteErrorView";

export interface ProtectedErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ProtectedError({
  error,
  reset,
}: ProtectedErrorProps): React.ReactElement {
  return (
    <RouteErrorView
      error={error}
      reset={reset}
      logScope="protected.error-boundary"
    />
  );
}
