"use client";

import Link from "next/link";

import { Loader2, MessageCircle, Search, Users } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";

import { ConversationListItem } from "./ConversationListItem";

import type { ConversationSummary } from "@/features/chat/types";

export interface ConversationListProps {
  readonly conversations: readonly ConversationSummary[];
  readonly activeConversationId: string | null;
  readonly search: string;
  readonly onSearchChange: (value: string) => void;
  readonly onSelectConversation: (conversationId: string) => void;
  readonly isLoading: boolean;
  readonly isLoadingMore: boolean;
  readonly hasMore: boolean;
  readonly onLoadMore: () => void;
  readonly onlineUserIds?: ReadonlySet<string>;
  readonly isPeerTyping?: (conversationId: string | null) => boolean;
}

export function ConversationList({
  conversations,
  activeConversationId,
  search,
  onSearchChange,
  onSelectConversation,
  isLoading,
  isLoadingMore,
  hasMore,
  onLoadMore,
  onlineUserIds,
  isPeerTyping,
}: ConversationListProps) {
  return (
    <div className="flex h-full flex-col border-border bg-card">
      <div className="border-b-2 border-border bg-accent/45 p-3.5">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-foreground"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="h-10 rounded-full bg-card pl-10"
          />
        </div>
      </div>

      <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
        {isLoading ? (
          <div className="space-y-2 p-1" aria-label="Loading conversations">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 rounded-xl p-2">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
              <MessageCircle className="size-5 stroke-[2.25]" />
            </div>
            <p className="text-sm font-bold text-foreground">
              {search.trim().length > 0
                ? "No matching conversations"
                : "No messages yet"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {search.trim().length > 0
                ? "Try a different username or display name."
                : "Start a 1-on-1 chat with any of your friends."}
            </p>
            {search.trim().length === 0 ? (
              <Button asChild variant="outline" size="sm" className="mt-4 rounded-full">
                <Link href="/friends">
                  <Users className="mr-1.5 size-3.5" />
                  Go to Friends
                </Link>
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            {conversations.map((conversation) => (
              <ConversationListItem
                key={conversation.conversationId}
                conversation={conversation}
                isActive={conversation.conversationId === activeConversationId}
                isOnline={onlineUserIds?.has(conversation.peer.userId) ?? false}
                isTyping={isPeerTyping?.(conversation.conversationId) ?? false}
                onSelect={onSelectConversation}
              />
            ))}

            {hasMore ? (
              <div className="pt-2 text-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onLoadMore}
                  disabled={isLoadingMore}
                  className="w-full"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    "Load more"
                  )}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
