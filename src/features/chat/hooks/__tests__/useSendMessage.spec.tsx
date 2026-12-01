import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EMPTY_CHAT_MESSAGES_PAGE } from "@/lib/api/chat/chat.api";

import { useSendMessage } from "@/features/chat/hooks/useSendMessage";
import { CHAT_KEYS } from "@/features/chat/query-keys";

import type { InfiniteData } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { ChatMessagesPage } from "@/features/chat/types";

const mockSendMessage = vi.fn();

vi.mock("@/features/chat/services", () => ({
  sendMessage: (...args: unknown[]) => mockSendMessage(...args),
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useSendMessage", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    queryClient.setQueryData<InfiniteData<ChatMessagesPage>>(
      CHAT_KEYS.messages("conv-1"),
      {
        pages: [EMPTY_CHAT_MESSAGES_PAGE],
        pageParams: [null],
      },
    );
  });

  it("reconciles optimistic message with server response using clientMessageId", async () => {
    const clientMessageId = "11111111-1111-4111-8111-111111111111";
    mockSendMessage.mockResolvedValueOnce({
      id: "msg-server-1",
      messageId: "msg-server-1",
      conversationId: "conv-1",
      senderId: "user-1",
      clientMessageId,
      content: "Hey!",
      deletedAt: null,
      createdAt: "2026-12-01T10:00:00.000Z",
      deliveryState: "sent",
    });

    const { result } = renderHook(() => useSendMessage(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.sendAsync({
        conversationId: "conv-1",
        content: "Hey!",
        senderId: "user-1",
        clientMessageId,
      });
    });

    await waitFor(() => {
      const cached = queryClient.getQueryData<InfiniteData<ChatMessagesPage>>(
        CHAT_KEYS.messages("conv-1"),
      );
      expect(cached?.pages[0]?.items).toHaveLength(1);
      expect(cached?.pages[0]?.items[0]?.messageId).toBe("msg-server-1");
      expect(cached?.pages[0]?.items[0]?.deliveryState).toBe("sent");
    });
  });

  it("marks optimistic message as failed when request rejects", async () => {
    const clientMessageId = "22222222-2222-4222-8222-222222222222";
    mockSendMessage.mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderHook(() => useSendMessage(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.send({
        conversationId: "conv-1",
        content: "Will fail",
        senderId: "user-1",
        clientMessageId,
      });
    });

    await waitFor(() => {
      const cached = queryClient.getQueryData<InfiniteData<ChatMessagesPage>>(
        CHAT_KEYS.messages("conv-1"),
      );
      expect(cached?.pages[0]?.items[0]?.deliveryState).toBe("failed");
    });
  });
});
