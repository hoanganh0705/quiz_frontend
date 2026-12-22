"use client";

import { useChatPresenceSocket } from "@/features/chat/hooks/useChatPresenceSocket";

export function ChatPresenceSyncLayer(): null {
  useChatPresenceSocket();

  return null;
}
