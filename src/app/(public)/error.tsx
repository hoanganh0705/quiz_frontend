"use client";

import { RouteErrorView } from "@/components/shell/RouteErrorView";

export interface PublicErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function PublicError({
  error,
  reset,
}: PublicErrorProps): React.ReactElement {
  return (
    <RouteErrorView
      error={error}
      reset={reset}
      logScope="public.error-boundary"
    />
  );
}
