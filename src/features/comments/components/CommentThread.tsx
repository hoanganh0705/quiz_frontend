"use client";

import { useMemo, useState } from "react";
import { CornerDownRight, Loader2 } from "lucide-react";

import { cn } from "@/shared/utils/merge-class-names";

import { useQuizComments } from "@/features/comments/hooks/useQuizComments";
import { REPLY_DEFAULT_LIMIT } from "@/features/comments/types";

import { CommentItem, CommentItemSkeleton } from "./CommentItem";

import type {
  CommentItem as CommentItemType,
  CommentThreadItem,
} from "@/features/comments/types";

export interface CommentThreadProps {
  thread: CommentThreadItem;

  quizId: string;

  currentUserId?: string | null;

  isAuthenticated: boolean;

  className?: string;
}

function ThreadConnectorElbow({
  compact = false,
  offsetClass = "left-[17px]",
}: {
  compact?: boolean;
  offsetClass?: string;
}): React.ReactElement {
  return (
    <svg
      aria-hidden="true"
      viewBox={compact ? "0 0 24 16" : "0 0 24 24"}
      fill="none"
      className={cn(
        "pointer-events-none absolute top-0 w-6 text-border",
        offsetClass,
        compact ? "h-4" : "h-6",
      )}
    >
      <path
        d={compact ? "M1 0 V6 Q1 15 10 15 H24" : "M1 0 V13 Q1 23 11 23 H24"}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Depth-1 reply branch in a 2-level thread (Facebook / YouTube style).
 * All new replies attach to `rootThreadId` with an `@username` mention so threads
 * never indent past depth 1. Legacy nested replies (if any already exist in DB)
 * are rendered flat at depth 1 without extra horizontal indentation.
 */
function CommentReplyBranch({
  comment,
  rootThreadId,
  rootRepliesCount,
  quizId,
  currentUserId,
  isAuthenticated,
  onRootReplied,
}: {
  comment: CommentItemType;
  rootThreadId: string;
  rootRepliesCount: number;
  quizId: string;
  currentUserId: string | null;
  isAuthenticated: boolean;
  onRootReplied: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const subRepliesQuery = useQuizComments(
    expanded
      ? { quizId, filters: { parentId: comment.id, limit: REPLY_DEFAULT_LIMIT } }
      : { quizId: null },
  );

  const childReplies: readonly CommentItemType[] = useMemo(() => {
    if (!expanded) return [];
    return subRepliesQuery.items
      .filter(
        (item) => item.id !== comment.id && item.parentCommentId === comment.id,
      )
      .map((item): CommentItemType => {
        const { replies: _replies, ...rest } = item as CommentThreadItem;
        void _replies;
        return rest as unknown as CommentItemType;
      });
  }, [expanded, subRepliesQuery.items, comment.id]);

  const childCount = comment.repliesCount;
  const hasLegacyChildren = childCount > 0 || childReplies.length > 0;
  const showLoadMore = expanded && subRepliesQuery.hasMore;
  const showLoading =
    expanded && subRepliesQuery.isLoading && childReplies.length === 0;

  return (
    <div className="relative flex flex-col">
      <CommentItem
        comment={comment}
        depth={1}
        quizId={quizId}
        currentUserId={currentUserId}
        isAuthenticated={isAuthenticated}
        replyParentCommentId={rootThreadId}
        replyTargetRepliesCount={rootRepliesCount}
        onReplied={onRootReplied}
      />

      {hasLegacyChildren ? (
        expanded ? (
          <div
            className="flex flex-col"
            data-testid={`comment-thread-replies-${comment.id}`}
          >
            {childReplies.map((child) => (
              <div key={child.id} className="pt-2.5">
                <CommentReplyBranch
                  comment={child}
                  rootThreadId={rootThreadId}
                  rootRepliesCount={rootRepliesCount}
                  quizId={quizId}
                  currentUserId={currentUserId}
                  isAuthenticated={isAuthenticated}
                  onRootReplied={onRootReplied}
                />
              </div>
            ))}

            {showLoading ? (
              <div className="pt-2.5">
                <CommentItemSkeleton depth={1} />
              </div>
            ) : null}

            {showLoadMore ? (
              <div className="flex items-center pt-2">
                <button
                  type="button"
                  onClick={() => subRepliesQuery.loadMore()}
                  disabled={subRepliesQuery.isLoadingMore}
                  data-testid={`comment-thread-load-more-${comment.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline cursor-pointer disabled:opacity-50"
                >
                  {subRepliesQuery.isLoadingMore ? (
                    <Loader2
                      className="animate-spin motion-reduce:animate-none"
                      size={12}
                      aria-hidden="true"
                    />
                  ) : (
                    <CornerDownRight size={13} aria-hidden="true" />
                  )}
                  View more replies
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="pt-2 pl-9">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              data-testid={`comment-thread-toggle-${comment.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
            >
              <CornerDownRight size={13} aria-hidden="true" />
              View {childCount} {childCount === 1 ? "reply" : "replies"}
            </button>
          </div>
        )
      ) : null}
    </div>
  );
}

export function CommentThread({
  thread,
  quizId,
  currentUserId,
  isAuthenticated,
  className,
}: CommentThreadProps) {
  const firstPageReplies = useMemo<readonly CommentItemType[]>(
    () => thread.replies ?? [],
    [thread.replies],
  );

  const remaining = Math.max(0, thread.repliesCount - firstPageReplies.length);
  const hasExtraReplies = remaining > 0;

  // Replies start collapsed by default; once expanded they remain visible.
  const [expanded, setExpanded] = useState(false);

  const repliesQuery = useQuizComments(
    expanded && hasExtraReplies
      ? { quizId, filters: { parentId: thread.id, limit: REPLY_DEFAULT_LIMIT } }
      : { quizId: null },
  );

  const extraReplies: readonly CommentItemType[] = useMemo(() => {
    if (!expanded || !hasExtraReplies) return [];
    return repliesQuery.items
      .filter((item) => item.id !== thread.id)
      .map((item): CommentItemType => {
        const { replies: _replies, ...rest } = item as CommentThreadItem;
        void _replies;
        return rest as unknown as CommentItemType;
      });
  }, [expanded, hasExtraReplies, repliesQuery.items, thread.id]);

  const totalReplies = thread.repliesCount;
  const hasReplies = totalReplies > 0 || firstPageReplies.length > 0;
  const allVisibleReplies = useMemo(() => {
    const seen = new Set<string>();
    const combined: CommentItemType[] = [];
    for (const r of [...firstPageReplies, ...extraReplies]) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        combined.push(r);
      }
    }
    return combined;
  }, [firstPageReplies, extraReplies]);

  const showLoadMore = expanded && hasExtraReplies && repliesQuery.hasMore;
  const showLoadingExtra =
    expanded &&
    hasExtraReplies &&
    repliesQuery.isLoading &&
    repliesQuery.items.length === 0;

  return (
    <section
      className={cn("relative flex flex-col", className)}
      data-testid={`comment-thread-${thread.id}`}
      data-thread-id={thread.id}
    >
      {/* ─── Top-level comment with vertical trunk connector ───────── */}
      <div className="relative">
        {hasReplies ? (
          <div
            className="pointer-events-none absolute left-[17px] top-10 bottom-0 w-0.5 bg-border"
            aria-hidden="true"
          />
        ) : null}
        <CommentItem
          comment={thread}
          depth={0}
          quizId={quizId}
          currentUserId={currentUserId ?? null}
          isAuthenticated={isAuthenticated}
          onReplied={() => setExpanded(true)}
        />
      </div>

      {/* ─── Replies branch (default collapsed; one-way expand) ────── */}
      {hasReplies ? (
        expanded ? (
          <div className="flex flex-col">
            {allVisibleReplies.length > 0 ? (
              <div
                className="flex flex-col"
                data-testid={`comment-thread-replies-${thread.id}`}
              >
                {allVisibleReplies.map((reply, idx) => {
                  const isLastItem =
                    idx === allVisibleReplies.length - 1 &&
                    !showLoadMore &&
                    !showLoadingExtra;
                  return (
                    <div key={reply.id} className="relative pl-11 pt-2.5">
                      {!isLastItem ? (
                        <div
                          className="pointer-events-none absolute left-[17px] top-0 bottom-0 w-0.5 bg-border"
                          aria-hidden="true"
                        />
                      ) : null}
                      <ThreadConnectorElbow />
                      <CommentReplyBranch
                        comment={reply}
                        rootThreadId={thread.id}
                        rootRepliesCount={totalReplies}
                        quizId={quizId}
                        currentUserId={currentUserId ?? null}
                        isAuthenticated={isAuthenticated}
                        onRootReplied={() => setExpanded(true)}
                      />
                    </div>
                  );
                })}
              </div>
            ) : null}

            {showLoadingExtra ? (
              <div className="relative pl-11 pt-2.5 space-y-2.5">
                {showLoadMore ? (
                  <div
                    className="pointer-events-none absolute left-[17px] top-0 bottom-0 w-0.5 bg-border"
                    aria-hidden="true"
                  />
                ) : null}
                <ThreadConnectorElbow />
                <CommentItemSkeleton depth={1} />
              </div>
            ) : null}

            {showLoadMore ? (
              <div className="relative flex items-center pl-11 pt-2">
                <ThreadConnectorElbow compact />
                <button
                  type="button"
                  onClick={() => repliesQuery.loadMore()}
                  disabled={repliesQuery.isLoadingMore}
                  data-testid={`comment-thread-load-more-${thread.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline cursor-pointer disabled:opacity-50"
                >
                  {repliesQuery.isLoadingMore ? (
                    <Loader2
                      className="animate-spin motion-reduce:animate-none"
                      size={12}
                      aria-hidden="true"
                    />
                  ) : (
                    <CornerDownRight size={13} aria-hidden="true" />
                  )}
                  View more replies
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="relative pl-11 pt-2">
            <ThreadConnectorElbow compact />
            <button
              type="button"
              onClick={() => setExpanded(true)}
              data-testid={`comment-thread-toggle-${thread.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
            >
              <CornerDownRight size={13} aria-hidden="true" />
              View {totalReplies} {totalReplies === 1 ? "reply" : "replies"}
            </button>
          </div>
        )
      ) : null}
    </section>
  );
}
