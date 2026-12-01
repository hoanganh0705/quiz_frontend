"use client";

import { memo } from "react";

import { AlertCircle, CheckCheck, RotateCcw, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";

import { formatTimestamp } from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

import type { DirectMessage } from "@/features/chat/types";

export interface MessageBubbleProps {
  readonly message: DirectMessage;
  readonly isOwn: boolean;
  readonly isSeen?: boolean;
  readonly onDelete?: (messageId: string) => void;
  readonly onRetry?: (message: DirectMessage) => void;
}

export const MessageBubble = memo(function MessageBubble({
  message,
  isOwn,
  isSeen = false,
  onDelete,
  onRetry,
}: MessageBubbleProps) {
  const isDeleted = message.deletedAt !== null;
  const isSending = message.deliveryState === "sending";
  const isFailed = message.deliveryState === "failed";

  return (
    <div
      className={cn(
        "group flex flex-col gap-1",
        isOwn ? "items-end" : "items-start",
      )}
    >
      <div
        className={cn(
          "flex max-w-[82%] items-center gap-1.5 sm:max-w-[70%]",
          isOwn ? "flex-row-reverse" : "flex-row",
        )}
      >
        <div
          className={cn(
            "rounded-xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap",
            isDeleted
              ? "border border-border bg-muted/40 italic text-muted-foreground"
              : isOwn
                ? "bg-brand text-brand-foreground"
                : "bg-muted text-foreground",
            isSending && "opacity-70",
            isFailed && "border border-destructive/50",
          )}
        >
          {isDeleted ? "This message was deleted" : message.content}
        </div>

        {isOwn && !isDeleted && !isSending && !isFailed && onDelete ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onDelete(message.messageId)}
            aria-label="Delete message"
            className="size-7 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5 px-1 font-mono text-[11px] tabular-nums text-muted-foreground">
        <span>{formatTimestamp(message.createdAt)}</span>
        {isSending ? <span>· Sending...</span> : null}
        {isFailed ? (
          <span className="inline-flex items-center gap-1 text-destructive">
            <AlertCircle className="size-3" />
            Failed
            {onRetry ? (
              <button
                type="button"
                onClick={() => onRetry(message)}
                className="inline-flex items-center gap-0.5 underline hover:no-underline"
              >
                <RotateCcw className="size-3" />
                Retry
              </button>
            ) : null}
          </span>
        ) : null}
        {isOwn && isSeen && !isSending && !isFailed && !isDeleted ? (
          <span className="inline-flex items-center gap-0.5 text-brand">
            <CheckCheck className="size-3" />
            Seen
          </span>
        ) : null}
      </div>
    </div>
  );
});
