"use client";

import {
  AlertCircle,
  FileQuestion,
  RefreshCw,
  ServerCrash,
  WifiOff,
} from "lucide-react";

import { getUserCopy } from "@/lib/api/error-codes";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

import type { ApiError } from "@/lib/api/core/ApiError";

export type ErrorStateVariant =
  | "default"
  | "network"
  | "server"
  | "notFound"
  | "empty";

export interface ErrorStateProps {
  error?: ApiError | null;
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryText?: string;
  variant?: ErrorStateVariant;
  className?: string;
  showIcon?: boolean;
  fullHeight?: boolean;
  "data-testid"?: string;
}

export function resolveApiErrorVariant(
  error: ApiError | null | undefined,
): ErrorStateVariant {
  if (!error) return "default";
  if (error.status === 0) return "network";
  if (error.status === 404) return "notFound";
  if (error.status >= 500) return "server";
  return "default";
}

const iconMap = {
  default: AlertCircle,
  network: WifiOff,
  server: ServerCrash,
  notFound: FileQuestion,
  empty: FileQuestion,
};

const defaultMessages = {
  default: {
    title: "Something went wrong",
    message: "An unexpected error occurred. Please try again.",
  },
  network: {
    title: "Connection Lost",
    message: "Please check your internet connection and try again.",
  },
  server: {
    title: "Server Error",
    message: "Our servers are experiencing issues. Please try again later.",
  },
  notFound: {
    title: "Not Found",
    message: "The resource you're looking for doesn't exist.",
  },
  empty: {
    title: "No Data",
    message: "There is nothing to display at the moment.",
  },
};

export function ErrorState({
  error,
  title,
  message,
  onRetry,
  retryText = "Try Again",
  variant,
  className,
  showIcon = true,
  fullHeight = false,
  "data-testid": testId,
}: ErrorStateProps) {
  const resolvedVariant =
    variant ?? (error ? resolveApiErrorVariant(error) : "default");
  const apiCopy = error ? getUserCopy(error.code) : null;
  const Icon = iconMap[resolvedVariant];
  const defaultContent = defaultMessages[resolvedVariant];
  const resolvedTitle = title ?? apiCopy?.title ?? defaultContent.title;
  const resolvedMessage = message ?? apiCopy?.body ?? defaultContent.message;

  return (
    <div
      data-testid={testId}
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border-2 border-border bg-card brutal-shadow-sm text-center p-8",
        fullHeight && "min-h-100",
        className,
      )}
    >
      {showIcon && (
        <div className="mb-4 p-3.5 rounded-2xl border-2 border-border bg-destructive/15 brutal-shadow-xs">
          <Icon className="w-8 h-8 text-destructive" aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display text-lg font-extrabold text-foreground mb-2">
        {resolvedTitle}
      </h3>
      <p className="text-sm text-foreground-secondary max-w-md mb-6">
        {resolvedMessage}
      </p>
      {onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          className="gap-2 hover:bg-brutal-yellow hover:text-sidebar-accent-foreground"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          {retryText}
        </Button>
      )}
    </div>
  );
}

interface InlineErrorProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function InlineError({ message, onRetry, className }: InlineErrorProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between p-3.5 bg-destructive/10 border-2 border-destructive rounded-xl brutal-shadow-xs",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <AlertCircle
          className="w-4 h-4 text-destructive shrink-0"
          aria-hidden="true"
        />
        <p className="text-sm text-destructive">{message}</p>
      </div>
      {onRetry && (
        <Button
          onClick={onRetry}
          size="sm"
          variant="ghost"
          className="text-destructive hover:bg-destructive/15"
        >
          <RefreshCw className="w-3 h-3" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
