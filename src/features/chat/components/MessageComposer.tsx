"use client";

import { useCallback, useState } from "react";

import { Lock, Send } from "lucide-react";

import { CHAT_MESSAGE_MAX_LENGTH } from "@/features/chat/types";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

import type { FormEvent, KeyboardEvent } from "react";
import type { ChatReadOnlyReason } from "@/features/chat/types";

export interface MessageComposerProps {
  readonly canSend: boolean;
  readonly readOnlyReason: ChatReadOnlyReason | null;
  readonly isSending?: boolean;
  readonly onSend: (content: string) => void;
  readonly onTypingChange?: (isTyping: boolean) => void;
}

const COUNTER_THRESHOLD = CHAT_MESSAGE_MAX_LENGTH - 200;

export function MessageComposer({
  canSend,
  readOnlyReason,
  isSending = false,
  onSend,
  onTypingChange,
}: MessageComposerProps) {
  const [draft, setDraft] = useState("");

  const trimmedLength = draft.trim().length;
  const isOverLimit = trimmedLength > CHAT_MESSAGE_MAX_LENGTH;
  const canSubmit = canSend && trimmedLength > 0 && !isOverLimit && !isSending;

  const submit = useCallback(() => {
    const trimmed = draft.trim();
    if (!canSend || trimmed.length === 0 || trimmed.length > CHAT_MESSAGE_MAX_LENGTH) {
      return;
    }
    onSend(trimmed);
    setDraft("");
    onTypingChange?.(false);
  }, [canSend, draft, onSend, onTypingChange]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  if (!canSend) {
    return (
      <div className="flex items-center gap-2 border-t border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <Lock className="size-4 shrink-0" />
        <span>
          {readOnlyReason === "blocked"
            ? "You can no longer message this user."
            : "You are no longer friends with this user. Message history is read-only."}
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-border bg-card p-3"
    >
      <div className="flex items-end gap-2">
        <textarea
          value={draft}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            onTypingChange?.(next.trim().length > 0);
          }}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          placeholder="Write a message... (Enter to send, Shift+Enter for newline)"
          aria-label="Message input"
          className="max-h-36 min-h-10 flex-1 resize-none rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />

        <Button
          type="submit"
          size="icon"
          disabled={!canSubmit}
          aria-label="Send message"
          className="size-10 shrink-0 rounded-md bg-brand text-brand-foreground hover:bg-brand-hover"
        >
          <Send className="size-4" />
        </Button>
      </div>

      {draft.length >= COUNTER_THRESHOLD ? (
        <div
          className={cn(
            "mt-1 text-right font-mono text-[11px] tabular-nums",
            isOverLimit ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {draft.length} / {CHAT_MESSAGE_MAX_LENGTH}
        </div>
      ) : null}
    </form>
  );
}
