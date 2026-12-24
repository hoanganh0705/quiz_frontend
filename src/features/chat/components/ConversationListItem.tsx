"use client";

import { memo } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";

import { formatRelativeTime } from "@/shared/utils/date-utils";
import { cn } from "@/shared/utils/merge-class-names";

import type { ConversationSummary } from "@/features/chat/types";

export interface ConversationListItemProps {
  readonly conversation: ConversationSummary;
  readonly isActive: boolean;
  readonly isOnline?: boolean;
  readonly isTyping?: boolean;
  readonly onSelect: (conversationId: string) => void;
}

function getPeerLabel(peer: ConversationSummary["peer"]): string {
  return peer.displayName?.trim() || peer.username;
}

function getInitials(label: string): string {
  return label.slice(0, 2).toUpperCase();
}

function formatLastMessagePreview(raw: string | null): string {
  if (!raw) return "Start the conversation";
  const withId = raw.match(/^> \[reply:[^\]]+\] [^\n]+\n\n([\s\S]*)$/);
  if (withId && withId[1]?.trim()) return withId[1].trim();
  const legacy = raw.match(/^> Replying to [^:\n]+: [^\n]+\n\n([\s\S]*)$/);
  if (legacy && legacy[1]?.trim()) return legacy[1].trim();
  // Fallback if an older truncated preview starts with a collapsed reply prefix
  if (/^>\s*\[reply:/i.test(raw)) {
    return "Replied to a message";
  }
  if (/^>\s*Replying to /i.test(raw)) {
    return "Replied to a message";
  }
  return raw;
}

export const ConversationListItem = memo(function ConversationListItem({
  conversation,
  isActive,
  isOnline = false,
  isTyping = false,
  onSelect,
}: ConversationListItemProps) {
  const peerLabel = getPeerLabel(conversation.peer);
  const timestamp = conversation.lastMessageAt ?? conversation.createdAt;
  const hasUnread = conversation.unreadCount > 0;

  return (
    <button
      type="button"
      onClick={() => {
        if (isActive) return;
        onSelect(conversation.conversationId);
      }}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isActive
          ? "border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs"
          : "border-transparent text-foreground hover:bg-accent/55",
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="size-10 border-2 border-border">
          {conversation.peer.avatarUrl ? (
            <AvatarImage src={conversation.peer.avatarUrl} alt={peerLabel} />
          ) : null}
          <AvatarFallback className="bg-accent text-xs font-extrabold text-accent-foreground">
            {getInitials(peerLabel)}
          </AvatarFallback>
        </Avatar>
        {isOnline ? (
          <span
            aria-label="Online"
            className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-card bg-success"
          />
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm",
              hasUnread || isActive ? "font-extrabold" : "font-semibold",
            )}
          >
            {peerLabel}
          </span>
          <span
            className={cn(
              "shrink-0 font-mono text-[11px] font-medium tabular-nums",
              isActive
                ? "text-sidebar-accent-foreground/75"
                : "text-muted-foreground",
            )}
          >
            {formatRelativeTime(timestamp)}
          </span>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-xs",
              isTyping
                ? isActive
                  ? "font-bold text-sidebar-accent-foreground"
                  : "font-bold text-brand"
                : isActive
                  ? "font-medium text-sidebar-accent-foreground/85"
                  : hasUnread
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground",
            )}
          >
            {isTyping
              ? "Typing..."
              : formatLastMessagePreview(conversation.lastMessagePreview)}
          </p>

          {hasUnread ? (
            <span
              className={cn(
                "inline-flex min-w-5 shrink-0 items-center justify-center rounded-full border-2 border-border px-1.5 py-0.5 font-mono text-[11px] font-extrabold tabular-nums",
                isActive
                  ? "bg-card text-foreground"
                  : "bg-brand text-brand-foreground",
              )}
            >
              {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
});
