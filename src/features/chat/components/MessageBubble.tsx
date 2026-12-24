"use client";

import { memo, useCallback, useState } from "react";

import {
  AlertCircle,
  Check,
  Copy,
  MoreHorizontal,
  Reply,
  RotateCcw,
  SmilePlus,
  Trash2,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";

import { formatTimestamp } from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

import type {
  ChatPeerSummary,
  DirectMessage,
  DirectMessageReaction,
} from "@/features/chat/types";

export const QUICK_REACTIONS = ["❤️", "😂", "😮", "😢", "😠", "👍"] as const;

export interface ParsedReplyContent {
  readonly replyToId: string | null;
  readonly quoteText: string | null;
  readonly body: string;
}

/**
 * Parses Messenger-style quoted replies encoded as:
 *   > [reply:<messageId>] <snippet>\n\n<message>
 * Also supports legacy:
 *   > Replying to <Author>: <snippet>\n\n<message>
 */
export function parseQuotedContent(raw: string): ParsedReplyContent {
  const withId = raw.match(/^> \[reply:([^\]]+)\] ([^\n]+)\n\n([\s\S]*)$/);
  if (withId) {
    return {
      replyToId: withId[1]?.trim() || null,
      quoteText: withId[2]?.trim() || null,
      body: withId[3] ?? "",
    };
  }
  const legacy = raw.match(/^> Replying to ([^:\n]+): ([^\n]+)\n\n([\s\S]*)$/);
  if (legacy) {
    return {
      replyToId: null,
      quoteText: legacy[2]?.trim() || null,
      body: legacy[3] ?? "",
    };
  }
  return { replyToId: null, quoteText: null, body: raw };
}

export function formatQuotedReply(
  replyToMessageId: string,
  quotedContent: string,
  replyBody: string,
): string {
  const cleaned = parseQuotedContent(quotedContent)
    .body.replace(/\s+/g, " ")
    .trim();
  const snippet = cleaned.length > 90 ? `${cleaned.slice(0, 87)}...` : cleaned;
  return `> [reply:${replyToMessageId}] ${snippet}\n\n${replyBody}`;
}

export interface MessageBubbleProps {
  readonly message: DirectMessage;
  readonly isOwn: boolean;
  readonly currentUserId?: string | null;
  readonly isFirstInGroup?: boolean;
  readonly isLastInGroup?: boolean;
  readonly isSeen?: boolean;
  readonly isHighlighted?: boolean;
  readonly peer?: ChatPeerSummary;
  readonly ownAvatarUrl?: string | null;
  readonly ownLabel?: string;
  readonly reactions?: readonly DirectMessageReaction[];
  readonly onToggleReaction?: (messageId: string, emoji: string) => void;
  readonly onReply?: (message: DirectMessage) => void;
  readonly onJumpToMessage?: (
    replyToId: string | null,
    quoteText: string | null,
  ) => void;
  readonly onCopy?: (text: string) => void;
  readonly onDelete?: (messageId: string) => void;
  readonly onRetry?: (message: DirectMessage) => void;
}

function getBubbleRadius(
  isOwn: boolean,
  isFirstInGroup: boolean,
  isLastInGroup: boolean,
): string {
  if (isFirstInGroup && isLastInGroup) {
    return "rounded-2xl";
  }
  if (isOwn) {
    if (isFirstInGroup) return "rounded-2xl rounded-br-md";
    if (isLastInGroup) return "rounded-2xl rounded-tr-md";
    return "rounded-2xl rounded-r-md";
  }
  if (isFirstInGroup) return "rounded-2xl rounded-bl-md";
  if (isLastInGroup) return "rounded-2xl rounded-tl-md";
  return "rounded-2xl rounded-l-md";
}

export const MessageBubble = memo(function MessageBubble({
  message,
  isOwn,
  currentUserId = null,
  isFirstInGroup = true,
  isLastInGroup = true,
  isSeen = false,
  isHighlighted = false,
  peer,
  ownAvatarUrl = null,
  ownLabel = "You",
  reactions = [],
  onToggleReaction,
  onReply,
  onJumpToMessage,
  onCopy,
  onDelete,
  onRetry,
}: MessageBubbleProps) {
  const [reactionPickerOpen, setReactionPickerOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const groupedReactions = Array.from(
    reactions.reduce((acc, item) => {
      const existing = acc.get(item.emoji);
      if (existing) {
        existing.count += 1;
        if (currentUserId && item.userId === currentUserId) {
          existing.reactedByMe = true;
        }
      } else {
        acc.set(item.emoji, {
          emoji: item.emoji,
          count: 1,
          reactedByMe: Boolean(currentUserId && item.userId === currentUserId),
        });
      }
      return acc;
    }, new Map<string, { emoji: string; count: number; reactedByMe: boolean }>()),
  ).map(([, value]) => value);

  const isDeleted = message.deletedAt !== null;
  const isSending = message.deliveryState === "sending";
  const isFailed = message.deliveryState === "failed";
  const canInteract = !isDeleted && !isSending && !isFailed;

  const parsed = isDeleted
    ? { replyToId: null, quoteText: null, body: "" }
    : parseQuotedContent(message.content);

  const peerLabel = peer ? peer.displayName?.trim() || peer.username : "Player";
  const timestampLabel = formatTimestamp(message.createdAt);

  const handleCopy = useCallback(() => {
    const textToCopy = parsed.body || message.content;
    if (onCopy) {
      onCopy(textToCopy);
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(textToCopy);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [message.content, onCopy, parsed.body]);

  const bubbleRadius = getBubbleRadius(isOwn, isFirstInGroup, isLastInGroup);

  return (
    <div
      className={cn(
        "group/msg flex flex-col",
        isOwn ? "items-end" : "items-start",
        isFirstInGroup ? "mt-3 first:mt-0" : "mt-0.5",
      )}
    >
      <div
        className={cn(
          "flex w-full items-end gap-2",
          isOwn ? "justify-end" : "justify-start",
        )}
      >
        {/* Peer avatar at the last line of consecutive peer messages */}
        {!isOwn ? (
          <div className="w-7 shrink-0">
            {isLastInGroup ? (
              <Avatar className="size-7 border-2 border-border">
                {peer?.avatarUrl ? (
                  <AvatarImage src={peer.avatarUrl} alt={peerLabel} />
                ) : null}
                <AvatarFallback className="bg-accent text-[10px] font-extrabold text-accent-foreground">
                  {peerLabel.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            ) : null}
          </div>
        ) : null}

        <div
          className={cn(
            "flex max-w-[80%] items-center gap-1 sm:max-w-[68%]",
            isOwn ? "flex-row-reverse" : "flex-row",
          )}
        >
          {/* Message bubble + optional quoted reply + reactions */}
          <div
            className={cn(
              "relative flex flex-col",
              isOwn ? "items-end" : "items-start",
              reactions.length > 0 && "mb-2.5",
            )}
          >
            {parsed.quoteText ? (
              <button
                type="button"
                onClick={() =>
                  onJumpToMessage?.(parsed.replyToId, parsed.quoteText)
                }
                title="Jump to replied message"
                className={cn(
                  "-mb-2.5 flex max-w-full cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-border bg-brutal-yellow-soft px-3 pt-1.5 pb-3.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-brutal-yellow focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  isOwn ? "rounded-br-md" : "rounded-bl-md",
                )}
              >
                <Reply
                  className="size-3 shrink-0 opacity-75"
                  aria-hidden="true"
                />
                <span className="line-clamp-2 break-words">
                  {parsed.quoteText}
                </span>
              </button>
            ) : null}

            <div
              title={timestampLabel}
              className={cn(
                "relative z-10 px-4 py-2.5 text-sm font-medium leading-relaxed break-words whitespace-pre-wrap transition-colors",
                bubbleRadius,
                isDeleted
                  ? "border-2 border-dashed border-border/50 bg-muted/70 italic text-muted-foreground"
                  : isOwn
                    ? "border-2 border-border bg-brand text-brand-foreground brutal-shadow-xs"
                    : "border-2 border-border bg-card text-foreground brutal-shadow-xs",
                isSending && "opacity-70",
                isFailed && "border-2 border-destructive",
                isHighlighted &&
                  "ring-2 ring-brutal-yellow ring-offset-2 ring-offset-background",
              )}
            >
              {isDeleted ? "This message was unsent" : parsed.body}
            </div>

            {groupedReactions.length > 0 && !isDeleted ? (
              <div
                className={cn(
                  "absolute -bottom-3.5 z-20 flex items-center gap-1 rounded-full border-2 border-border bg-card px-2 py-0.5 text-xs brutal-shadow-xs",
                  isOwn ? "right-2" : "left-2",
                )}
              >
                {groupedReactions.map(({ emoji, count, reactedByMe }) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onToggleReaction?.(message.messageId, emoji)}
                    aria-label={
                      reactedByMe
                        ? `Remove ${emoji} reaction`
                        : `React with ${emoji}`
                    }
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-full px-0.5 leading-none transition-transform hover:scale-115",
                      reactedByMe && "font-semibold text-brand",
                    )}
                  >
                    <span>{emoji}</span>
                    {count > 1 ? (
                      <span className="text-[10px] tabular-nums">{count}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Messenger-style hover action bar */}
          {canInteract ? (
            <div
              className={cn(
                "relative flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/msg:opacity-100 focus-within:opacity-100",
                reactionPickerOpen && "opacity-100",
                isOwn ? "flex-row-reverse" : "flex-row",
              )}
            >
              {/* Quick React button + floating emoji bar */}
              {onToggleReaction ? (
                <div className="relative">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setReactionPickerOpen((open) => !open)}
                    aria-label="React to message"
                    title="React"
                    className="size-7 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <SmilePlus className="size-3.5" />
                  </Button>

                  {reactionPickerOpen ? (
                    <div
                      role="menu"
                      aria-label="Choose reaction"
                      className={cn(
                        "absolute bottom-8 z-20 flex items-center gap-1 rounded-full border-2 border-border bg-card px-2 py-1 brutal-shadow-sm",
                        isOwn ? "right-0" : "left-0",
                      )}
                    >
                      {QUICK_REACTIONS.map((emoji) => {
                        const active = groupedReactions.some(
                          (r) => r.emoji === emoji && r.reactedByMe,
                        );
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              onToggleReaction(message.messageId, emoji);
                              setReactionPickerOpen(false);
                            }}
                            aria-label={`React with ${emoji}`}
                            className={cn(
                              "flex size-7 items-center justify-center rounded-full text-base transition-transform hover:scale-125 hover:bg-muted",
                              active && "bg-brand/15 ring-1 ring-brand/40",
                            )}
                          >
                            {emoji}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Reply button */}
              {onReply ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onReply(message)}
                  aria-label="Reply to message"
                  title="Reply"
                  className="size-7 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Reply className="size-3.5" />
                </Button>
              ) : null}

              {/* More actions menu (Copy, Reply, Unsend/Delete) */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="More message options"
                    title="More"
                    className="size-7 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <MoreHorizontal className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align={isOwn ? "end" : "start"}
                  className="w-40"
                >
                  <DropdownMenuItem onClick={handleCopy}>
                    {copied ? (
                      <Check className="mr-2 size-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="mr-2 size-3.5" />
                    )}
                    <span>{copied ? "Copied" : "Copy text"}</span>
                  </DropdownMenuItem>
                  {onReply ? (
                    <DropdownMenuItem onClick={() => onReply(message)}>
                      <Reply className="mr-2 size-3.5" />
                      <span>Reply</span>
                    </DropdownMenuItem>
                  ) : null}
                  {isOwn && onDelete ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => onDelete(message.messageId)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 size-3.5" />
                        <span>Unsend</span>
                      </DropdownMenuItem>
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : null}
        </div>

        {/* Own avatar at the last line of consecutive own messages */}
        {isOwn ? (
          <div className="w-7 shrink-0">
            {isLastInGroup ? (
              <Avatar className="size-7 border-2 border-border">
                {ownAvatarUrl ? (
                  <AvatarImage src={ownAvatarUrl} alt={ownLabel} />
                ) : null}
                <AvatarFallback className="bg-brutal-yellow text-[10px] font-extrabold text-sidebar-accent-foreground">
                  {ownLabel.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Subtle status / delivery row (only when sending, failed, or Messenger-style mini seen avatar) */}
      {isSending ? (
        <span className="mt-1 mr-9 text-[11px] text-muted-foreground">
          Sending...
        </span>
      ) : isFailed ? (
        <span className="mt-1 mr-9 inline-flex items-center gap-1 text-[11px] text-destructive">
          <AlertCircle className="size-3" />
          Failed to send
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
      ) : isOwn && isSeen && !isDeleted ? (
        <div
          className="mt-1 mr-9 flex items-center gap-1"
          title={`Seen by ${peerLabel}`}
          aria-label={`Seen by ${peerLabel}`}
        >
          <Avatar className="size-4 ring-1 ring-background">
            {peer?.avatarUrl ? (
              <AvatarImage src={peer.avatarUrl} alt={peerLabel} />
            ) : null}
            <AvatarFallback className="bg-brand/15 text-[8px] font-semibold text-brand">
              {peerLabel.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>
      ) : null}
    </div>
  );
});
