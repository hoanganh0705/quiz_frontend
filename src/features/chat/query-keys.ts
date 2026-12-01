export const CHAT_KEYS = {
  all: ["chat"] as const,
  conversations: () => [...CHAT_KEYS.all, "conversations"] as const,
  conversationList: (search?: string) =>
    [...CHAT_KEYS.conversations(), { search: search?.trim() ?? "" }] as const,
  messages: (conversationId: string) =>
    [...CHAT_KEYS.all, "messages", conversationId] as const,
  unreadCount: () => [...CHAT_KEYS.all, "unread-count"] as const,
} as const;
