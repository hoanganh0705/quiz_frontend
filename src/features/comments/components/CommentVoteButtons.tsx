"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/shared/utils/merge-class-names";

import { useVoteComment } from "@/features/comments/hooks/useVoteComment";

import type {
  CommentUserVote,
  CommentVoteDirection,
} from "@/features/comments/types";

export interface CommentVoteButtonsProps {
  commentId: string;

  quizId?: string;

  userVote?: CommentUserVote;

  votesCount: number;
  upvotesCount: number;
  downvotesCount: number;

  isOwner?: boolean;

  isAuthenticated?: boolean;

  size?: "sm" | "md";

  showCounts?: boolean;

  className?: string;
}

export function CommentVoteButtons({
  commentId,
  quizId,
  userVote = null,
  votesCount,
  upvotesCount,
  downvotesCount,
  isOwner = false,
  isAuthenticated = true,
  size = "md",
  showCounts = true,
  className,
}: CommentVoteButtonsProps) {
  const toast = useToast();
  const [announcement, setAnnouncement] = useState<string>("");

  const { toggleVote, isLoading } = useVoteComment(commentId, {
    quizId,
    onError: (err) => {
      setAnnouncement("Vote could not be recorded");
      pushErrorToast(toast, err, "Couldn't record vote");
    },
  });

  if (isOwner || !isAuthenticated) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-xs font-mono tabular-nums text-muted-foreground",
          className,
        )}
        aria-label={isOwner ? "Your comment" : "Sign in to vote"}
        data-testid={`comment-vote-${commentId}`}
      >
        <ArrowUp size={12} aria-hidden="true" className="opacity-70" />
        <span>{votesCount}</span>
      </span>
    );
  }

  const handleClick = (direction: CommentVoteDirection) => {
    setAnnouncement(
      direction === "upvote"
        ? "Vote recorded: upvoted"
        : "Vote recorded: downvoted",
    );
    void toggleVote(direction, userVote);
  };

  const iconSize = size === "sm" ? 12 : 13;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2.5 text-xs text-muted-foreground",
        className,
      )}
      data-testid={`comment-vote-${commentId}`}
    >
      <button
        type="button"
        aria-label={`Upvote (${upvotesCount})`}
        aria-pressed={userVote === "upvote"}
        disabled={isLoading}
        onClick={() => handleClick("upvote")}
        className={cn(
          "inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs",
          userVote === "upvote"
            ? "text-brand"
            : "text-muted-foreground hover:text-foreground",
        )}
        data-testid={`comment-vote-${commentId}-up`}
      >
        <ArrowUp size={iconSize} aria-hidden="true" />
        {showCounts ? (
          <span className="font-mono tabular-nums">{upvotesCount}</span>
        ) : null}
      </button>
      <button
        type="button"
        aria-label={`Downvote (${downvotesCount})`}
        aria-pressed={userVote === "downvote"}
        disabled={isLoading}
        onClick={() => handleClick("downvote")}
        className={cn(
          "inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs",
          userVote === "downvote"
            ? "text-rose-600 dark:text-rose-400"
            : "text-muted-foreground hover:text-foreground",
        )}
        data-testid={`comment-vote-${commentId}-down`}
      >
        <ArrowDown size={iconSize} aria-hidden="true" />
        {showCounts ? (
          <span className="font-mono tabular-nums">{downvotesCount}</span>
        ) : null}
      </button>
      <span
        className="sr-only"
        aria-label={`Net votes: ${votesCount}`}
      >
        {votesCount}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
