"use client";

import { Loader2 } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import type { AvailabilityStatus } from "@/features/auth/errors/auth-errors";

const AVAILABILITY_TEXT: Record<AvailabilityStatus, string> = {
  idle: "",
  silent: "",
  checking: "Checking…",
  available: "Available",
  unavailable: "Not available",
  rate_limited:
    "Too many checks. You can still submit — we will confirm everything by email.",
  server:
    "We cannot check right now. You can still submit — we will confirm by email.",
};

export interface AvailabilityIndicatorProps {
  status: AvailabilityStatus;
  className?: string;
}

export function AvailabilityIndicator({
  status,
  className,
}: AvailabilityIndicatorProps) {
  if (status === "idle" || status === "silent") {
    return null;
  }

  const assertive = status === "rate_limited" || status === "server";

  const colorClass =
    status === "available"
      ? "text-emerald-600 dark:text-emerald-400"
      : status === "unavailable"
        ? "text-amber-600 dark:text-amber-400"
        : status === "checking"
          ? "text-muted-foreground"
          : "text-destructive";

  return (
    <div
      role="status"
      aria-live={assertive ? "assertive" : "polite"}
      className={cn("flex items-center gap-2 text-xs", colorClass, className)}
    >
      {status === "checking" ? (
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
      ) : null}
      <span aria-hidden={status === "checking" ? "true" : undefined}>
        {AVAILABILITY_TEXT[status]}
      </span>
    </div>
  );
}
