import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConversationList } from "@/features/chat/components/ConversationList";

import type { ConversationSummary } from "@/features/chat/types";

const sampleConversation: ConversationSummary = {
  id: "conv-1",
  conversationId: "conv-1",
  peer: {
    userId: "user-2",
    username: "alex",
    displayName: "Alex Mercer",
    avatarUrl: null,
  },
  lastMessageId: "msg-1",
  lastMessagePreview: "Ready for a quiz?",
  lastMessageAt: "2026-12-01T10:00:00.000Z",
  unreadCount: 3,
  peerLastReadAt: null,
  canSend: true,
  readOnlyReason: null,
  createdAt: "2026-12-01T09:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

describe("ConversationList", () => {
  it("renders conversations with unread badge and fires onSelectConversation", () => {
    const onSelect = vi.fn();
    render(
      <ConversationList
        conversations={[sampleConversation]}
        activeConversationId={null}
        search=""
        onSearchChange={vi.fn()}
        onSelectConversation={onSelect}
        isLoading={false}
        isLoadingMore={false}
        hasMore={false}
        onLoadMore={vi.fn()}
      />,
    );

    expect(screen.getByText("Alex Mercer")).toBeTruthy();
    expect(screen.getByText("Ready for a quiz?")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();

    fireEvent.click(screen.getByText("Alex Mercer"));
    expect(onSelect).toHaveBeenCalledWith("conv-1");
  });

  it("renders empty state with Friends CTA when there are no conversations", () => {
    render(
      <ConversationList
        conversations={[]}
        activeConversationId={null}
        search=""
        onSearchChange={vi.fn()}
        onSelectConversation={vi.fn()}
        isLoading={false}
        isLoadingMore={false}
        hasMore={false}
        onLoadMore={vi.fn()}
      />,
    );

    expect(screen.getByText("No messages yet")).toBeTruthy();
    expect(screen.getByText("Go to Friends")).toBeTruthy();
  });
});
