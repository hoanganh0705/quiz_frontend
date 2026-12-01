"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { CHAT_KEYS } from "@/features/chat/query-keys";
import { getChatUnreadCount } from "@/features/chat/services";

export function useChatUnreadCount(): {
  readonly totalUnread: number;
  readonly isLoading: boolean;
} {
  const { isAuthenticated } = useAuthSession();

  const query = useQuery({
    queryKey: CHAT_KEYS.unreadCount(),
    queryFn: getChatUnreadCount,
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  return {
    totalUnread: query.data?.totalUnread ?? 0,
    isLoading: isAuthenticated ? query.isLoading : false,
  };
}
