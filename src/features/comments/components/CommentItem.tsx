"use client";

import { useState } from "react";
import { Flag, Loader2 } from "lucide-react";

import { formatRelativeTime } from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

import { VipAvatarRing } from "@/features/vip";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";

import { CommentDeletedPlaceholder } from "./CommentDeletedPlaceholder";
import { CommentEditInline } from "./CommentEditInline";
import { CommentReplyForm } from "./CommentReplyForm";
import { CommentReportDialog } from "./CommentReportDialog";
import { CommentVoteButtons } from "./CommentVoteButtons";

import type {
  CommentItem as CommentItemType,
  CommentThreadItem,
  CommentUserVote,
} from "@/features/comments/types";

export interface CommentItemProps {
  comment: CommentThreadItem | CommentItemType;

  depth?: number;

  currentUserId?: string | null;

  isAuthenticated: boolean;

  onDeleted?: (commentId: string) => void;

  onReplied?: (parentCommentId: string) => void;

  /** Root thread ID where replies to this comment should attach (keeps threads flat at 2 levels). */
  replyParentCommentId?: string;

  /** Reply count of the root thread (used for thread reply-cap checks). */
  replyTargetRepliesCount?: number;

  quizId: string;

  className?: string;
}

const HIDDEN_BY_MODERATOR_LABEL = "[Comment hidden by moderator]";
const MAX_BODY_LENGTH_TOP = 2000;
const MAX_BODY_LENGTH_REPLY = 1000;

export function CommentItem({
  comment,
  depth = 0,
  currentUserId,
  isAuthenticated,
  onDeleted,
  onReplied,
  replyParentCommentId,
  replyTargetRepliesCount,
  quizId,
  className,
}: CommentItemProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reported, setReported] = useState(false);

  const isOwner = currentUserId === comment.authorId;
  const isReply = depth > 0;
  const isDeleted = comment.deletedAt !== null;
  const isHidden = comment.isHidden;

  const userVote: CommentUserVote =
    (comment as CommentThreadItem).userVote ?? null;

  const authorDisplayName = stringOrFallback(
    comment.author.displayName,
    comment.author.username,
  );
  const authorAvatarUrl = stringOrNull(comment.author.avatarUrl);

  return (
    <article
      className={cn(
        "flex items-start gap-2.5",
        isDeleted && "opacity-75",
        className,
      )}
      data-testid={`comment-item-${comment.id}`}
      data-depth={depth}
      data-owner={isOwner ? "true" : "false"}
      data-deleted={isDeleted ? "true" : "false"}
      data-hidden={isHidden ? "true" : "false"}
    >
      {/* ─── Left: Avatar ──────────────────────────────────────────── */}
      <VipAvatarRing
        isVip={Boolean(comment.author?.isVip)}
        size="sm"
        gapClassName="bg-card"
        className="relative z-10"
      >
        <Avatar
          className={cn(
            "relative z-10 shrink-0",
            !comment.author?.isVip && "ring-2 ring-card",
            isReply ? "size-7" : "size-9",
          )}
          aria-hidden="true"
        >
          {authorAvatarUrl ? (
            <AvatarImage src={authorAvatarUrl} alt={authorDisplayName} />
          ) : null}
          <AvatarFallback className="text-xs font-semibold">
            {initials(authorDisplayName)}
          </AvatarFallback>
        </Avatar>
      </VipAvatarRing>

      {/* ─── Right: Facebook-style speech bubble + compact action strip ─ */}
      <div className="min-w-0 flex-1">
        {/* Speech bubble */}
        <div
          className={cn(
            "inline-block max-w-full rounded-2xl px-3.5 py-2",
            isDeleted || isHidden
              ? "border border-dashed border-border bg-muted/30"
              : "bg-muted/65 dark:bg-muted/50",
          )}
        >
          <header className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold leading-tight text-foreground">
              {authorDisplayName}
            </span>
            {isOwner ? (
              <span
                className="rounded-full bg-brand/15 px-1.5 py-0.5 text-2xs font-semibold leading-none text-brand"
                data-testid={`comment-item-self-tag-${comment.id}`}
              >
                you
              </span>
            ) : null}
          </header>

          <div className="mt-0.5">
            {isDeleted ? (
              <CommentDeletedPlaceholder className="h-auto py-0.5 text-xs" />
            ) : isHidden ? (
              <p
                className="text-sm italic text-muted-foreground"
                data-testid={`comment-item-hidden-${comment.id}`}
                role="status"
              >
                <span aria-hidden="true">{HIDDEN_BY_MODERATOR_LABEL}</span>
                <span className="sr-only">
                  This comment was hidden by a moderator.
                </span>
              </p>
            ) : (
              <p
                className="text-sm leading-relaxed text-foreground whitespace-pre-wrap wrap-break-word"
                data-testid={`comment-item-body-${comment.id}`}
                data-test-body-length={comment.body.length}
              >
                {renderBodyWithMentions(comment.body)}
              </p>
            )}
          </div>
        </div>

        {/* Compact action strip underneath bubble */}
        {!isDeleted && !isHidden ? (
          <footer className="mt-1 ml-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <time
              className="text-xs text-muted-foreground"
              dateTime={comment.createdAt}
              title={comment.createdAt}
            >
              {formatRelativeTime(comment.createdAt)}
            </time>

            <CommentVoteButtons
              commentId={comment.id}
              quizId={quizId}
              userVote={userVote}
              votesCount={comment.votesCount}
              upvotesCount={comment.upvotesCount}
              downvotesCount={comment.downvotesCount}
              isOwner={isOwner}
              isAuthenticated={isAuthenticated}
              size={isReply ? "sm" : "md"}
            />

            {isAuthenticated ? (
              <span
                className="contents"
                data-testid={`comment-item-reply-form-${comment.id}`}
              >
                <CommentReplyForm
                  quizId={quizId}
                  parentCommentId={replyParentCommentId ?? comment.id}
                  targetCommentId={comment.id}
                  replyToAuthorName={authorDisplayName}
                  replyToUsername={comment.author.username}
                  prefillMention={isReply}
                  useEmptyPrompt={depth === 0}
                  repliesCount={replyTargetRepliesCount ?? comment.repliesCount}
                  onReplied={() =>
                    onReplied?.(replyParentCommentId ?? comment.id)
                  }
                />
              </span>
            ) : null}

            {isAuthenticated && !isOwner ? (
              reported ? (
                <span
                  className="inline-flex items-center gap-1 text-muted-foreground"
                  data-testid={`comment-item-reported-${comment.id}`}
                  aria-label="You reported this comment"
                >
                  <Flag size={11} aria-hidden="true" />
                  Reported
                </span>
              ) : (
                <button
                  type="button"
                  className="font-semibold text-muted-foreground hover:text-destructive hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
                  onClick={() => setReportOpen(true)}
                  data-testid={`comment-item-report-${comment.id}`}
                >
                  Report
                </button>
              )
            ) : null}

            {isOwner ? (
              <CommentEditInline
                commentId={comment.id}
                quizId={quizId}
                initialBody={comment.body}
                parentCommentId={
                  isReply ? (comment.parentCommentId ?? null) : null
                }
                isOwner={isOwner}
                maxLength={
                  isReply ? MAX_BODY_LENGTH_REPLY : MAX_BODY_LENGTH_TOP
                }
                onDeleted={() => onDeleted?.(comment.id)}
              />
            ) : null}
          </footer>
        ) : null}
      </div>

      <CommentReportDialog
        commentId={comment.id}
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        onReported={() => {
          setReported(true);
        }}
      />
    </article>
  );
}

function renderBodyWithMentions(body: string): React.ReactNode {
  const parts = body.split(/(@[a-zA-Z0-9_-]{1,30})/g);
  if (parts.length === 1) return body;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <span key={idx} className="font-medium text-brand">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]?.[0] ?? "?").toUpperCase();
  const first = parts[0]?.[0] ?? "";
  const last = parts[parts.length - 1]?.[0] ?? "";
  return (first + last).toUpperCase();
}

function stringOrFallback(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.length > 0) return value;
  return fallback;
}

function stringOrNull(value: unknown): string | null {
  if (typeof value === "string" && value.length > 0) return value;
  return null;
}

export function CommentItemSkeleton({ depth = 0 }: { depth?: number }) {
  return (
    <div
      className="flex items-start gap-2.5"
      aria-busy="true"
      data-testid={`comment-item-skeleton-${depth}`}
    >
      <Skeleton
        className={cn("shrink-0 rounded-full", depth > 0 ? "size-7" : "size-9")}
      />
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="w-full max-w-md rounded-2xl bg-muted/50 p-3 space-y-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-3/4" />
        </div>
        <div className="ml-2 flex items-center gap-3">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3 w-10" />
          <Loader2 className="ml-auto hidden" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
