"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";

import { ArrowDown, ArrowLeft, Loader2, MessageSquare } from "lucide-react";

import { useToast } from "@/providers/ToastProvider";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import { formatTimestamp } from "@/shared/utils/date-utils";

import {
  MessageBubble,
  formatQuotedReply,
  parseQuotedContent,
} from "./MessageBubble";
import { MessageComposer, type ReplyPreview } from "./MessageComposer";

import type { ConversationSummary, DirectMessage } from "@/features/chat/types";

const DIVIDER_WINDOW_MS = 15 * 60_000;
const NEAR_BOTTOM_THRESHOLD_PX = 120;
const LOAD_OLDER_THRESHOLD_PX = 120;
const INSTANT_JUMP_DISTANCE_PX = 1_200;

export interface MessageThreadProps {
  readonly conversation: ConversationSummary | null;
  readonly currentUserId: string | null;
  readonly currentUserAvatarUrl?: string | null;
  readonly currentUserLabel?: string;
  readonly messages: readonly DirectMessage[];
  readonly isLoading: boolean;
  readonly isLoadingOlder: boolean;
  readonly hasOlder: boolean;
  readonly onLoadOlder: () => void;
  readonly onSend: (content: string) => void;
  readonly onToggleReaction?: (messageId: string, emoji: string) => void;
  readonly onDeleteMessage: (messageId: string) => void;
  readonly onRetryMessage: (message: DirectMessage) => void;
  readonly onBackMobile?: () => void;
  readonly onTypingChange?: (isTyping: boolean) => void;
  readonly isPeerOnline?: boolean;
  readonly isPeerTyping?: boolean;
}

export function MessageThread({
  conversation,
  currentUserId,
  currentUserAvatarUrl = null,
  currentUserLabel = "You",
  messages,
  isLoading,
  isLoadingOlder,
  hasOlder,
  onLoadOlder,
  onSend,
  onToggleReaction,
  onDeleteMessage,
  onRetryMessage,
  onBackMobile,
  onTypingChange,
  isPeerOnline = false,
  isPeerTyping = false,
}: MessageThreadProps) {
  const toast = useToast();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const topSentinelRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const messageNodeMapRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const firstMessageId = messages[0]?.messageId;
  const lastMessage = messages.at(-1);
  const lastMessageId = lastMessage?.messageId;
  const lastMessageSenderId = lastMessage?.senderId ?? null;
  const conversationId = conversation?.conversationId ?? null;

  const isNearBottomRef = useRef(true);
  const lastConversationIdRef = useRef<string | null>(conversationId);
  const initializedConversationIdRef = useRef<string | null>(null);
  const prevLastMessageIdRef = useRef<string | undefined>(undefined);
  const pendingPrependAnchorRef = useRef<{
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);

  const [replyingTo, setReplyingTo] = useState<ReplyPreview | null>(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState<
    string | null
  >(null);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  const [newMessagesWhileAway, setNewMessagesWhileAway] = useState(0);

  const scrollElementToBottom = useCallback((behavior: ScrollBehavior) => {
    const container = scrollContainerRef.current;
    if (container && typeof container.scrollTo === "function") {
      container.scrollTo({ top: container.scrollHeight, behavior });
    } else if (container) {
      container.scrollTop = container.scrollHeight;
    } else {
      bottomRef.current?.scrollIntoView({ behavior });
    }
    isNearBottomRef.current = true;
  }, []);

  const triggerLoadOlder = useCallback(() => {
    if (
      !hasOlder ||
      isLoadingOlder ||
      isLoading ||
      !conversationId ||
      initializedConversationIdRef.current !== conversationId
    ) {
      return;
    }
    const container = scrollContainerRef.current;
    if (container && pendingPrependAnchorRef.current === null) {
      pendingPrependAnchorRef.current = {
        scrollHeight: container.scrollHeight,
        scrollTop: container.scrollTop,
      };
    }
    onLoadOlder();
  }, [conversationId, hasOlder, isLoading, isLoadingOlder, onLoadOlder]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // Preserve scroll anchor when older messages are prepended above the viewport.
  useLayoutEffect(() => {
    const anchor = pendingPrependAnchorRef.current;
    const container = scrollContainerRef.current;
    if (!anchor || !container) return;

    const delta = container.scrollHeight - anchor.scrollHeight;
    if (delta > 0) {
      container.scrollTop = anchor.scrollTop + delta;
      pendingPrependAnchorRef.current = null;
    }
  }, [firstMessageId, messages.length]);

  // Clear stale prepend anchor if loading finished without adding messages.
  useEffect(() => {
    if (!isLoadingOlder && pendingPrependAnchorRef.current !== null) {
      pendingPrependAnchorRef.current = null;
    }
  }, [isLoadingOlder]);

  // Handle conversation switch, initial instant jump to bottom, and smart
  // auto-scroll when new messages arrive.
  useLayoutEffect(() => {
    if (lastConversationIdRef.current !== conversationId) {
      lastConversationIdRef.current = conversationId;
      initializedConversationIdRef.current = null;
      prevLastMessageIdRef.current = undefined;
      pendingPrependAnchorRef.current = null;
      isNearBottomRef.current = true;
      setReplyingTo(null);
      setHighlightedMessageId(null);
      setShowJumpToLatest(false);
      setNewMessagesWhileAway(0);
    }

    if (!conversationId || isLoading) return;

    if (initializedConversationIdRef.current !== conversationId) {
      if (messages.length === 0) return;
      scrollElementToBottom("auto");
      initializedConversationIdRef.current = conversationId;
      prevLastMessageIdRef.current = lastMessageId;
      return;
    }

    if (lastMessageId && lastMessageId !== prevLastMessageIdRef.current) {
      prevLastMessageIdRef.current = lastMessageId;
      const isOwnLatest =
        currentUserId !== null && lastMessageSenderId === currentUserId;

      if (isOwnLatest || isNearBottomRef.current) {
        scrollElementToBottom("smooth");
        setShowJumpToLatest(false);
        setNewMessagesWhileAway(0);
      } else {
        setShowJumpToLatest(true);
        setNewMessagesWhileAway((count) => count + 1);
      }
    }
  }, [
    conversationId,
    currentUserId,
    isLoading,
    lastMessageId,
    lastMessageSenderId,
    messages.length,
    scrollElementToBottom,
  ]);

  // Keep typing indicator visible only when already near the bottom.
  useEffect(() => {
    if (isPeerTyping && isNearBottomRef.current) {
      scrollElementToBottom("smooth");
    }
  }, [isPeerTyping, scrollElementToBottom]);

  // Automatically load older messages when the user scrolls near the top.
  useEffect(() => {
    const root = scrollContainerRef.current;
    const sentinel = topSentinelRef.current;
    if (!root || !sentinel || !hasOlder || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          triggerLoadOlder();
        }
      },
      {
        root,
        rootMargin: `${LOAD_OLDER_THRESHOLD_PX}px 0px 0px 0px`,
        threshold: 0,
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasOlder, triggerLoadOlder]);

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const nearBottom = distanceFromBottom <= NEAR_BOTTOM_THRESHOLD_PX;
    isNearBottomRef.current = nearBottom;

    if (nearBottom) {
      setShowJumpToLatest(false);
      setNewMessagesWhileAway(0);
    } else {
      setShowJumpToLatest(true);
    }

    if (container.scrollTop <= LOAD_OLDER_THRESHOLD_PX) {
      triggerLoadOlder();
    }
  }, [triggerLoadOlder]);

  const handleJumpToLatestClick = useCallback(() => {
    const container = scrollContainerRef.current;
    const distanceFromBottom = container
      ? container.scrollHeight - container.scrollTop - container.clientHeight
      : 0;
    scrollElementToBottom(
      distanceFromBottom > INSTANT_JUMP_DISTANCE_PX ? "auto" : "smooth",
    );
    setShowJumpToLatest(false);
    setNewMessagesWhileAway(0);
  }, [scrollElementToBottom]);

  const peerLabel = conversation
    ? conversation.peer.displayName?.trim() || conversation.peer.username
    : "";

  const handleReply = useCallback(
    (message: DirectMessage) => {
      const authorLabel =
        message.senderId === currentUserId ? "yourself" : peerLabel;
      const body = parseQuotedContent(message.content).body;
      setReplyingTo({
        messageId: message.messageId,
        authorLabel,
        content: body,
      });
    },
    [currentUserId, peerLabel],
  );

  const handleCopy = useCallback(
    (text: string) => {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        void navigator.clipboard.writeText(text);
      }
      toast.success("Copied", "Message text copied to clipboard.");
    },
    [toast],
  );

  const handleComposerSend = useCallback(
    (content: string) => {
      if (replyingTo) {
        onSend(
          formatQuotedReply(replyingTo.messageId, replyingTo.content, content),
        );
        setReplyingTo(null);
        return;
      }
      onSend(content);
    },
    [onSend, replyingTo],
  );

  const handleJumpToMessage = useCallback(
    (replyToId: string | null, quoteText: string | null) => {
      let targetId = replyToId;
      if (!targetId && quoteText) {
        const normalized = quoteText.replace(/\.\.\.$/, "").trim();
        const match = [...messages]
          .reverse()
          .find((m) =>
            parseQuotedContent(m.content)
              .body.replace(/\s+/g, " ")
              .trim()
              .startsWith(normalized),
          );
        targetId = match?.messageId ?? null;
      }

      if (!targetId) return;
      const node = messageNodeMapRef.current.get(targetId);
      if (!node) return;

      node.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedMessageId(targetId);
      if (highlightTimerRef.current !== null) {
        clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = setTimeout(() => {
        highlightTimerRef.current = null;
        setHighlightedMessageId(null);
      }, 1_800);
    },
    [messages],
  );

  if (!conversation) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-background bg-editorial-grid px-6 text-center">
        <div className="mb-3 flex size-14 items-center justify-center rounded-2xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-sm">
          <MessageSquare className="size-6 stroke-[2.25]" />
        </div>
        <h2 className="font-display text-lg font-extrabold text-foreground">
          Select a conversation
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Choose a friend from the list on the left to read messages or start
          chatting.
        </p>
      </div>
    );
  }

  const peerLastReadMs = conversation.peerLastReadAt
    ? Date.parse(conversation.peerLastReadAt)
    : null;

  let lastOwnMessageId: string | null = null;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (
      messages[i].senderId === currentUserId &&
      messages[i].deletedAt === null
    ) {
      lastOwnMessageId = messages[i].messageId;
      break;
    }
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Neo-Brutalist thread header */}
      <div className="flex items-center gap-3 border-b-2 border-border bg-card px-4 py-3.5">
        {onBackMobile ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onBackMobile}
            aria-label="Back to conversations"
            className="size-9 rounded-full lg:hidden"
          >
            <ArrowLeft className="size-4" />
          </Button>
        ) : null}

        <div className="relative shrink-0">
          <Avatar className="size-10 shrink-0 border-2 border-border">
            {conversation.peer.avatarUrl ? (
              <AvatarImage src={conversation.peer.avatarUrl} alt={peerLabel} />
            ) : null}
            <AvatarFallback className="bg-accent text-xs font-extrabold text-accent-foreground">
              {peerLabel.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {isPeerOnline ? (
            <span
              aria-label="Online"
              className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-card bg-success"
            />
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <Link
            href={`/users/${conversation.peer.username}`}
            className="block truncate text-base font-extrabold text-foreground hover:text-brand transition-colors"
          >
            {peerLabel}
          </Link>
          <p
            className={
              isPeerTyping
                ? "truncate text-xs font-bold text-brand"
                : isPeerOnline
                  ? "truncate text-xs font-bold text-emerald-700 dark:text-emerald-400"
                  : "truncate font-mono text-xs text-muted-foreground"
            }
          >
            {isPeerTyping
              ? "Typing..."
              : isPeerOnline
                ? "Active now"
                : `@${conversation.peer.username}`}
          </p>
        </div>
      </div>

      {/* Scrollable message list with subtle editorial grid & floating Jump-to-latest control */}
      <div className="relative flex flex-1 flex-col overflow-hidden bg-background bg-editorial-grid">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 py-4"
        >
          <div ref={topSentinelRef} aria-hidden="true" className="h-1 w-full" />

          {isLoadingOlder ? (
            <div
              role="status"
              aria-live="polite"
              className="mb-3 flex items-center justify-center gap-2 py-1 text-xs text-muted-foreground"
            >
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              <span>Loading older messages...</span>
            </div>
          ) : !hasOlder && !isLoading && messages.length > 0 ? (
            <div className="mb-4 text-center text-xs text-muted-foreground">
              Beginning of conversation
            </div>
          ) : null}

          {isLoading ? (
            <div className="space-y-3" aria-label="Loading messages">
              <Skeleton className="h-10 w-2/5 rounded-2xl" />
              <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
              <Skeleton className="h-12 w-3/5 rounded-2xl" />
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No messages yet. Say hello to {peerLabel}!
            </div>
          ) : (
            messages.map((message, index) => {
              const prev = index > 0 ? messages[index - 1] : null;
              const next =
                index < messages.length - 1 ? messages[index + 1] : null;

              const currentMs = Date.parse(message.createdAt);
              const prevMs = prev ? Date.parse(prev.createdAt) : null;
              const nextMs = next ? Date.parse(next.createdAt) : null;

              const showTimeDivider =
                !prev ||
                (prevMs !== null &&
                  !Number.isNaN(currentMs) &&
                  !Number.isNaN(prevMs) &&
                  currentMs - prevMs >= DIVIDER_WINDOW_MS);

              const sameAsPrev =
                !showTimeDivider &&
                prev !== null &&
                prev.senderId === message.senderId;

              const nextHasDivider =
                next !== null &&
                nextMs !== null &&
                !Number.isNaN(currentMs) &&
                !Number.isNaN(nextMs) &&
                nextMs - currentMs >= DIVIDER_WINDOW_MS;

              const sameAsNext =
                next !== null &&
                !nextHasDivider &&
                next.senderId === message.senderId;

              const isOwn = message.senderId === currentUserId;
              const isSeen =
                isOwn &&
                message.messageId === lastOwnMessageId &&
                peerLastReadMs !== null &&
                !Number.isNaN(currentMs) &&
                peerLastReadMs >= currentMs;

              return (
                <div
                  key={message.clientMessageId ?? message.messageId}
                  ref={(el) => {
                    if (el) {
                      messageNodeMapRef.current.set(message.messageId, el);
                    } else {
                      messageNodeMapRef.current.delete(message.messageId);
                    }
                  }}
                >
                  {showTimeDivider ? (
                    <div className="my-4 flex items-center justify-center">
                      <span className="rounded-full border-2 border-border bg-card px-3 py-0.5 font-mono text-[11px] font-bold text-foreground brutal-shadow-xs">
                        {formatTimestamp(message.createdAt)}
                      </span>
                    </div>
                  ) : null}

                  <MessageBubble
                    message={message}
                    isOwn={isOwn}
                    currentUserId={currentUserId}
                    isFirstInGroup={!sameAsPrev}
                    isLastInGroup={!sameAsNext}
                    isSeen={isSeen}
                    isHighlighted={highlightedMessageId === message.messageId}
                    peer={conversation.peer}
                    ownAvatarUrl={currentUserAvatarUrl}
                    ownLabel={currentUserLabel}
                    reactions={message.reactions ?? []}
                    onToggleReaction={onToggleReaction}
                    onReply={conversation.canSend ? handleReply : undefined}
                    onJumpToMessage={handleJumpToMessage}
                    onCopy={handleCopy}
                    onDelete={isOwn ? onDeleteMessage : undefined}
                    onRetry={isOwn ? onRetryMessage : undefined}
                  />
                </div>
              );
            })
          )}

          {isPeerTyping ? (
            <div
              role="status"
              aria-live="polite"
              data-testid="typing-indicator"
              className="mt-3 flex items-end gap-2 text-xs text-muted-foreground"
            >
              <Avatar className="size-7 shrink-0 border-2 border-border">
                {conversation.peer.avatarUrl ? (
                  <AvatarImage
                    src={conversation.peer.avatarUrl}
                    alt={peerLabel}
                  />
                ) : null}
                <AvatarFallback className="bg-accent text-[10px] font-extrabold text-accent-foreground">
                  {peerLabel.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="inline-flex items-center gap-1 rounded-2xl border-2 border-border bg-card px-3.5 py-2.5 brutal-shadow-xs">
                <span className="size-1.5 animate-bounce rounded-full bg-foreground [animation-delay:-0.3s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-foreground [animation-delay:-0.15s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-foreground" />
              </div>
            </div>
          ) : null}

          <div ref={bottomRef} />
        </div>

        {showJumpToLatest ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
            <Button
              type="button"
              size="sm"
              variant={newMessagesWhileAway > 0 ? "default" : "secondary"}
              onClick={handleJumpToLatestClick}
              aria-label="Jump to latest messages"
              className="pointer-events-auto rounded-full border-2 border-border brutal-shadow-sm"
            >
              <ArrowDown className="mr-1.5 size-3.5" aria-hidden="true" />
              {newMessagesWhileAway > 0
                ? `${newMessagesWhileAway} new ${newMessagesWhileAway === 1 ? "message" : "messages"}`
                : "Jump to latest"}
            </Button>
          </div>
        ) : null}
      </div>

      <MessageComposer
        canSend={conversation.canSend}
        readOnlyReason={conversation.readOnlyReason}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
        onSend={handleComposerSend}
        onTypingChange={onTypingChange}
      />
    </div>
  );
}
