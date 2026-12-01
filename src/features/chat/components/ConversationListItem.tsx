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
  readonly onSelect: (conversationId: string) => void;
}

function getPeerLabel(peer: ConversationSummary["peer"]): string {
  return peer.displayName?.trim() || peer.username;
}

function getInitials(label: string): string {
  return label.slice(0, 2).toUpperCase();
}

export const ConversationListItem = memo(function ConversationListItem({
  conversation,
  isActive,
  isOnline = false,
  onSelect,
}: ConversationListItemProps) {
  const peerLabel = getPeerLabel(conversation.peer);
  const timestamp = conversation.lastMessageAt ?? conversation.createdAt;
  const hasUnread = conversation.unreadCount > 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(conversation.conversationId)}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
        isActive
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "hover:bg-main-hover text-foreground",
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="size-10">
          {conversation.peer.avatarUrl ? (
            <AvatarImage src={conversation.peer.avatarUrl} alt={peerLabel} />
          ) : null}
          <AvatarFallback className="bg-brand/15 text-xs font-semibold text-brand">
            {getInitials(peerLabel)}
          </AvatarFallback>
        </Avatar>
        {isOnline ? (
          <span
            aria-label="Online"
            className="absolute right-0 bottom-0 size-2.5 rounded-full bg-success ring-2 ring-card"
          />
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm",
              hasUnread || isActive ? "font-semibold" : "font-medium",
            )}
          >
            {peerLabel}
          </span>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
            {formatRelativeTime(timestamp)}
          </span>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-xs",
              hasUnread
                ? "font-medium text-foreground"
                : "text-muted-foreground",
            )}
          >
            {conversation.lastMessagePreview ?? "Start the conversation"}
          </p>

          {hasUnread ? (
            <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-brand-foreground">
              {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
});
