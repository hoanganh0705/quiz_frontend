"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

import { ArrowLeft, Loader2, MessageSquare } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

import { MessageBubble } from "./MessageBubble";
import { MessageComposer } from "./MessageComposer";

import type { ConversationSummary, DirectMessage } from "@/features/chat/types";

export interface MessageThreadProps {
  readonly conversation: ConversationSummary | null;
  readonly currentUserId: string | null;
  readonly messages: readonly DirectMessage[];
  readonly isLoading: boolean;
  readonly isLoadingOlder: boolean;
  readonly hasOlder: boolean;
  readonly onLoadOlder: () => void;
  readonly onSend: (content: string) => void;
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
  messages,
  isLoading,
  isLoadingOlder,
  hasOlder,
  onLoadOlder,
  onSend,
  onDeleteMessage,
  onRetryMessage,
  onBackMobile,
  onTypingChange,
  isPeerOnline = false,
  isPeerTyping = false,
}: MessageThreadProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastMessageId = messages.at(-1)?.messageId;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.conversationId, lastMessageId]);

  if (!conversation) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-background/40 px-6 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <MessageSquare className="size-6" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Select a conversation
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Choose a friend from the list on the left to read messages or start
          chatting.
        </p>
      </div>
    );
  }

  const peerLabel =
    conversation.peer.displayName?.trim() || conversation.peer.username;
  const peerLastReadMs = conversation.peerLastReadAt
    ? Date.parse(conversation.peerLastReadAt)
    : null;

  let lastOwnMessageId: string | null = null;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].senderId === currentUserId && messages[i].deletedAt === null) {
      lastOwnMessageId = messages[i].messageId;
      break;
    }
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">
        {onBackMobile ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBackMobile}
            aria-label="Back to conversations"
            className="size-8 lg:hidden"
          >
            <ArrowLeft className="size-4" />
          </Button>
        ) : null}

        <div className="relative shrink-0">
          <Avatar className="size-9">
            {conversation.peer.avatarUrl ? (
              <AvatarImage src={conversation.peer.avatarUrl} alt={peerLabel} />
            ) : null}
            <AvatarFallback className="bg-brand/15 text-xs font-semibold text-brand">
              {peerLabel.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {isPeerOnline ? (
            <span
              aria-label="Online"
              className="absolute right-0 bottom-0 size-2.5 rounded-full bg-success ring-2 ring-card"
            />
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <Link
            href={`/users/${conversation.peer.username}`}
            className="block truncate text-sm font-semibold text-foreground hover:underline"
          >
            {peerLabel}
          </Link>
          <p className="truncate text-xs text-muted-foreground">
            {isPeerTyping
              ? "Typing..."
              : isPeerOnline
                ? "Online"
                : `@${conversation.peer.username}`}
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {hasOlder ? (
          <div className="text-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onLoadOlder}
              disabled={isLoadingOlder}
            >
              {isLoadingOlder ? (
                <>
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  Loading older messages...
                </>
              ) : (
                "Load older messages"
              )}
            </Button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="space-y-3" aria-label="Loading messages">
            <Skeleton className="h-10 w-2/5 rounded-xl" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-xl" />
            <Skeleton className="h-12 w-3/5 rounded-xl" />
          </div>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No messages yet. Say hello to {peerLabel}!
          </div>
        ) : (
          messages.map((message) => {
            const isOwn = message.senderId === currentUserId;
            const createdMs = Date.parse(message.createdAt);
            const isSeen =
              isOwn &&
              message.messageId === lastOwnMessageId &&
              peerLastReadMs !== null &&
              !Number.isNaN(createdMs) &&
              peerLastReadMs >= createdMs;

            return (
              <MessageBubble
                key={message.clientMessageId ?? message.messageId}
                message={message}
                isOwn={isOwn}
                isSeen={isSeen}
                onDelete={isOwn ? onDeleteMessage : undefined}
                onRetry={isOwn ? onRetryMessage : undefined}
              />
            );
          })
        )}

        <div ref={bottomRef} />
      </div>

      <MessageComposer
        canSend={conversation.canSend}
        readOnlyReason={conversation.readOnlyReason}
        onSend={onSend}
        onTypingChange={onTypingChange}
      />
    </div>
  );
}
