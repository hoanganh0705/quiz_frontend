"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Loader2, MessageSquare, Send } from "lucide-react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/shared/utils/merge-class-names";

import { useCreateComment } from "@/features/comments/hooks/useCreateComment";
import { useQuizComments } from "@/features/comments/hooks/useQuizComments";

import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";

import { CommentItemSkeleton } from "./CommentItem";
import { CommentThread } from "./CommentThread";

import type { CommentThreadItem } from "@/features/comments/types";

export interface CommentThreadListProps {
  quizId: string;

  currentUserId?: string | null;

  isAuthenticated: boolean;

  className?: string;
}

const MAX_BODY_LENGTH = 2000;
const TOP_LEVEL_SKELETON_COUNT = 3;

export function CommentThreadList({
  quizId,
  currentUserId,
  isAuthenticated,
  className,
}: CommentThreadListProps) {
  const toast = useToast();
  const lastLoadMoreErrorRef = useRef<unknown>(null);
  const { items, isLoading, isLoadingMore, hasMore, loadMore, error, refresh } =
    useQuizComments({ quizId });

  useEffect(() => {
    if (!error || items.length === 0) {
      lastLoadMoreErrorRef.current = null;
      return;
    }
    if (lastLoadMoreErrorRef.current === error) return;
    lastLoadMoreErrorRef.current = error;
    pushErrorToast(toast, error, "Couldn't load more comments");
  }, [error, items.length, toast]);

  return (
    <div
      className={cn("flex flex-col gap-5", className)}
      data-testid="comment-thread-list"
      data-quiz-id={quizId}
    >
      {/* ─── Top-level composer (auth-gated) ────────────────────────── */}
      {isAuthenticated ? (
        <TopLevelCommentForm quizId={quizId} onPosted={refresh} />
      ) : null}

      {/* ─── List ──────────────────────────────────────────────────── */}
      {isLoading && items.length === 0 ? (
        <SkeletonList />
      ) : error && items.length === 0 ? (
        <ListErrorBanner error={error} onRetry={refresh} />
      ) : items.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-xs">
          <div
            className="flex max-h-[32rem] flex-col gap-5 overflow-y-auto pr-1"
            data-testid="comment-thread-list-scroll"
          >
            {(items as readonly CommentThreadItem[]).map((thread) => (
              <CommentThread
                key={thread.id}
                thread={thread}
                quizId={quizId}
                currentUserId={currentUserId ?? null}
                isAuthenticated={isAuthenticated}
              />
            ))}
          </div>

          {/* ─── "Load more" ────────────────────────────────────────── */}
          {hasMore ? (
            <div className="mt-4 flex justify-center border-t border-border/60 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => loadMore()}
                disabled={isLoadingMore}
                data-testid="comment-thread-list-load-more"
                className="text-sm"
              >
                {isLoadingMore ? (
                  <Loader2
                    className="mr-2 animate-spin motion-reduce:animate-none"
                    size={14}
                    aria-hidden="true"
                  />
                ) : null}
                Load more comments
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function TopLevelCommentForm({
  quizId,
  onPosted,
}: {
  quizId: string;
  onPosted: () => Promise<void> | void;
}) {
  const toast = useToast();
  const lastErrorRef = useRef<unknown>(null);
  const [body, setBody] = useState("");
  const { createComment, isLoading, error, errorCopy, resetError } =
    useCreateComment(quizId);

  useEffect(() => {
    if (!error) {
      lastErrorRef.current = null;
      return;
    }
    if (lastErrorRef.current === error) return;
    lastErrorRef.current = error;
    pushErrorToast(toast, error, "Couldn't post comment");
  }, [error, toast]);

  const trimmed = body.trim();
  const tooLong = trimmed.length > MAX_BODY_LENGTH;
  const empty = trimmed.length === 0;
  const submitDisabled = empty || tooLong || isLoading;

  const handleSubmit = useCallback(async () => {
    if (submitDisabled) return;
    const result = await createComment({ body: trimmed });
    if (result) {
      setBody("");
      resetError();
      toast.success("Comment posted");
      await onPosted();
    }
  }, [createComment, onPosted, resetError, submitDisabled, toast, trimmed]);

  const errorMessage = useMemo(() => {
    if (error && isApiError(error)) {
      return getUserCopy(error.code);
    }
    return errorCopy;
  }, [error, errorCopy]);

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
      data-testid="comment-top-level-form"
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
    >
      <label
        htmlFor="comment-top-level-body"
        className="text-sm font-medium text-foreground"
      >
        Add a comment
      </label>
      <Textarea
        id="comment-top-level-body"
        data-testid="comment-top-level-body"
        value={body}
        onChange={(e) => {
          setBody(e.currentTarget.value);
          if (error) resetError();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void handleSubmit();
          }
        }}
        placeholder="Share a tip, question, or takeaway from this quiz..."
        rows={3}
        maxLength={MAX_BODY_LENGTH}
        disabled={isLoading}
      />
      <div className="flex items-center justify-between gap-3">
        <span
          className={cn(
            "text-xs font-mono tabular-nums",
            tooLong ? "text-destructive" : "text-muted-foreground",
          )}
          aria-live="polite"
        >
          {trimmed.length} / {MAX_BODY_LENGTH}
        </span>
        <Button
          type="submit"
          size="sm"
          disabled={submitDisabled}
          aria-busy={isLoading || undefined}
          data-testid="comment-top-level-submit"
        >
          {isLoading ? (
            <Loader2
              className="mr-1.5 animate-spin motion-reduce:animate-none"
              size={14}
              aria-hidden="true"
            />
          ) : (
            <Send className="mr-1.5" size={14} aria-hidden="true" />
          )}
          {isLoading ? "Posting…" : "Post Comment"}
        </Button>
      </div>
      {errorMessage ? (
        <p
          role="alert"
          data-testid="comment-top-level-error"
          className="text-xs text-destructive"
        >
          {errorMessage.title}: {errorMessage.body}
        </p>
      ) : null}
    </form>
  );
}

function SkeletonList() {
  return (
    <div
      className="flex flex-col gap-4"
      data-testid="comment-thread-list-skeleton"
    >
      {Array.from({ length: TOP_LEVEL_SKELETON_COUNT }, (_, idx) => (
        <CommentItemSkeleton key={idx} depth={0} />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground"
      data-testid="comment-thread-list-empty"
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <MessageSquare size={20} aria-hidden="true" />
      </div>
      <p className="font-medium text-foreground">Be the first to comment.</p>
      <p className="max-w-sm text-xs text-muted-foreground">
        Start the conversation — your reply will appear here.
      </p>
    </div>
  );
}

function ListErrorBanner({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => Promise<void> | void;
}) {
  const copy = error && isApiError(error) ? getUserCopy(error.code) : null;
  return (
    <div
      role="alert"
      data-testid="comment-thread-list-error"
      className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
    >
      <AlertTriangle className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
      <div className="flex-1">
        <p className="font-medium text-foreground">
          {copy?.title ?? "Comments unavailable"}
        </p>
        <p className="text-xs text-muted-foreground">
          {copy?.body ?? "Please try again in a moment."}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => void onRetry()}
        data-testid="comment-thread-list-retry"
      >
        Retry
      </Button>
    </div>
  );
}
