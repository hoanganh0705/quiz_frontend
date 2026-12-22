"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, MessageSquare, Radio, RefreshCw } from "lucide-react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { logger } from "@/shared/log";
import { cn } from "@/shared/utils/merge-class-names";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useCommentRealtime } from "@/features/comments/hooks/useCommentRealtime";

import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import { CommentThreadList } from "./CommentThreadList";

export interface CommentsWidgetProps {
  quizId: string;

  className?: string;
}

export function CommentsWidget({ quizId, className }: CommentsWidgetProps) {
  return (
    <section
      aria-label="Comments"
      data-testid="comments-widget"
      data-quiz-id={quizId}
      className={cn("mt-12 border-t border-border pt-8", className)}
    >
      <WidgetBody quizId={quizId} />
    </section>
  );
}

function WidgetBody({ quizId }: { quizId: string }) {
  const {
    currentUserId,
    isAuthenticated,
    isBootstrapping: isAuthLoading,
  } = useAuthSession();

  const { isConnected } = useCommentRealtime(quizId, currentUserId, {
    enabled: isAuthenticated,
  });

  if (isAuthLoading) {
    return (
      <div
        data-testid="comments-widget-auth-skeleton"
        className="flex flex-col gap-4"
      >
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <CommentsErrorBoundary>
      <header className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageSquare
            size={20}
            aria-hidden="true"
            className="text-brand shrink-0"
          />
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Comments
          </h2>
          {isConnected ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/12 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
              title="Live updates enabled"
            >
              <Radio
                size={11}
                className="animate-pulse motion-reduce:animate-none"
                aria-hidden="true"
              />
              Live
            </span>
          ) : null}
        </div>
      </header>
      <CommentThreadList
        quizId={quizId}
        currentUserId={currentUserId}
        isAuthenticated={isAuthenticated}
      />
    </CommentsErrorBoundary>
  );
}

interface CommentsErrorBoundaryProps {
  children: ReactNode;
}

interface CommentsErrorBoundaryState {
  error: Error | null;
}

class CommentsErrorBoundary extends Component<
  CommentsErrorBoundaryProps,
  CommentsErrorBoundaryState
> {
  state: CommentsErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): CommentsErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error("comments.widget", "render error", {
      error,
      componentStack: info.componentStack,
    });
  }

  reset = (): void => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      const copy = isApiError(this.state.error)
        ? getUserCopy(this.state.error.code)
        : null;
      return (
        <div
          role="alert"
          data-testid="comments-widget-error"
          className="flex flex-col items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} aria-hidden="true" />
            <p className="font-medium text-foreground">
              {copy?.title ?? "Comments failed to load"}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            {copy?.body ??
              "Something went wrong rendering the comments section."}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={this.reset}
            data-testid="comments-widget-retry"
          >
            <RefreshCw size={14} className="mr-1.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
