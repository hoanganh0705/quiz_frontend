"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Play } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import { Button } from "@/components/ui/Button";

export interface ReviewGateStateProps {
  quizTitle?: string;

  startAttemptHref?: string;

  onStartAttempt?: () => void;

  hasActiveAttempt?: boolean;

  isStartingAttempt?: boolean;

  onRetry?: () => void;

  errorMessage?: string;

  className?: string;
}

export function ReviewGateNotice({
  quizTitle,
  startAttemptHref,
  onStartAttempt,
  hasActiveAttempt = false,
  isStartingAttempt = false,
  onRetry,
  errorMessage,
  className,
}: ReviewGateStateProps): React.ReactElement {
  const hasLiveCta =
    typeof startAttemptHref === "string" ||
    typeof onStartAttempt === "function";

  const heading = quizTitle
    ? `Complete an attempt before reviewing “${quizTitle}”`
    : "Complete an attempt before writing a review";

  return (
    <section
      role="status"
      aria-live="polite"
      data-testid="review-gate-state"
      className={cn(
        "flex flex-col gap-3.5 rounded-xl border border-dashed border-border bg-card/60 p-5 shadow-xs",
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {heading}
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          You can only review a quiz once you have a completed attempt for it.
          Finish a run, then come back to share your thoughts.
        </p>
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="text-sm text-destructive"
          data-testid="review-gate-state-error"
        >
          {errorMessage}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {hasLiveCta ? (
          typeof onStartAttempt === "function" ? (
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={isStartingAttempt}
              onClick={onStartAttempt}
              data-href={startAttemptHref ?? undefined}
              data-testid="review-gate-state-cta"
            >
              {isStartingAttempt ? (
                <>
                  <Loader2
                    aria-hidden="true"
                    className="mr-1.5 size-3.5 animate-spin motion-reduce:animate-none"
                  />
                  Starting…
                </>
              ) : (
                <>
                  <Play aria-hidden="true" className="mr-1.5 size-3.5" />
                  {hasActiveAttempt ? "Continue attempt" : "Start attempt"}
                </>
              )}
            </Button>
          ) : (
            <Button
              asChild
              variant="default"
              size="sm"
              data-testid="review-gate-state-cta"
            >
              <Link href={startAttemptHref!} data-href={startAttemptHref}>
                <Play aria-hidden="true" className="mr-1.5 size-3.5" />
                Start attempt
              </Link>
            </Button>
          )
        ) : (
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled
            aria-disabled="true"
            data-testid="review-gate-state-cta-unavailable"
          >
            Start attempt (coming soon)
          </Button>
        )}

        {onRetry ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRetry}
            data-testid="review-gate-state-retry"
          >
            Try again
          </Button>
        ) : null}
      </div>
    </section>
  );
}
