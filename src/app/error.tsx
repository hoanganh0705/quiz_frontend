"use client";

import Link from "next/link";
import { useEffect } from "react";

import { AlertTriangle, Home, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/Button";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { logger } from "@/shared/log";
import { cn } from "@/shared/utils/merge-class-names";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logger.error("app.error-boundary", "Unhandled error", {
      error,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div
      className={cn(
        PAGE_CONTAINER_CLASS,
        "bg-background flex items-center justify-center",
      )}
    >
      <div className="max-w-md w-full text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/15 mb-6">
          <AlertTriangle
            className="w-8 h-8 text-destructive"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-2xl font-bold text-foreground mb-2">
          Something went wrong!
        </h1>
        <p className="text-muted-foreground mb-8">
          We apologize for the inconvenience. An unexpected error has occurred.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            type="button"
            onClick={reset}
            className="bg-default hover:bg-default-hover text-default-foreground"
          >
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
            Try Again
          </Button>
          <Button asChild variant="outline" className="border-border">
            <Link href="/">
              <Home className="w-4 h-4 mr-2" aria-hidden="true" />
              Go Home
            </Link>
          </Button>
        </div>

        {error.digest && (
          <p className="mt-6 font-mono tabular-nums text-xs text-muted-foreground">
            Error ID: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
