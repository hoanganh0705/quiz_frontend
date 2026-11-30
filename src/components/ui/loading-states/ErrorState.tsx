"use client";

import {
  AlertCircle,
  FileQuestion,
  RefreshCw,
  ServerCrash,
  WifiOff,
} from "lucide-react";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryText?: string;
  variant?: "default" | "network" | "server" | "notFound" | "empty";
  className?: string;
  showIcon?: boolean;
  fullHeight?: boolean;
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
  title,
  message,
  onRetry,
  retryText = "Try Again",
  variant = "default",
  className,
  showIcon = true,
  fullHeight = false,
}: ErrorStateProps) {
  const Icon = iconMap[variant];
  const defaultContent = defaultMessages[variant];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center p-8",
        fullHeight && "min-h-100",
        className,
      )}
    >
      {showIcon && (
        <div className="mb-4 p-3 rounded-full bg-destructive/10">
          <Icon className="w-8 h-8 text-destructive" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-foreground mb-2">
        {title || defaultContent.title}
      </h3>
      <p className="text-sm text-foreground-secondary max-w-md mb-6">
        {message || defaultContent.message}
      </p>
      {onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          className="gap-2 hover:bg-default hover:text-default-foreground transition-colors"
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
        "flex items-center justify-between p-3 bg-destructive/10 border border-destructive/30 rounded-lg",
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
