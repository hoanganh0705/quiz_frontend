"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Lock, Reply, Send, Smile, ThumbsUp, X } from "lucide-react";

import { CHAT_MESSAGE_MAX_LENGTH } from "@/features/chat/types";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

import type { FormEvent, KeyboardEvent } from "react";
import type { ChatReadOnlyReason } from "@/features/chat/types";

export interface ReplyPreview {
  readonly messageId: string;
  readonly authorLabel: string;
  readonly content: string;
}

export interface MessageComposerProps {
  readonly canSend: boolean;
  readonly readOnlyReason: ChatReadOnlyReason | null;
  readonly isSending?: boolean;
  readonly replyingTo?: ReplyPreview | null;
  readonly onCancelReply?: () => void;
  readonly onSend: (content: string) => void;
  readonly onTypingChange?: (isTyping: boolean) => void;
}

const COUNTER_THRESHOLD = CHAT_MESSAGE_MAX_LENGTH - 200;
const TYPING_IDLE_MS = 2_500;
const COMPOSER_EMOJIS = [
  "😀",
  "😂",
  "😍",
  "🥳",
  "😎",
  "🤔",
  "😢",
  "🔥",
  "❤️",
  "👍",
  "👏",
  "🎉",
] as const;

export function MessageComposer({
  canSend,
  readOnlyReason,
  isSending = false,
  replyingTo = null,
  onCancelReply,
  onSend,
  onTypingChange,
}: MessageComposerProps) {
  const [draft, setDraft] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearIdleTimer();
    };
  }, [clearIdleTimer]);

  useEffect(() => {
    if (replyingTo) {
      textareaRef.current?.focus();
    }
  }, [replyingTo]);

  const trimmedLength = draft.trim().length;
  const isOverLimit = trimmedLength > CHAT_MESSAGE_MAX_LENGTH;
  const canSubmit = canSend && trimmedLength > 0 && !isOverLimit && !isSending;

  const submit = useCallback(() => {
    const trimmed = draft.trim();
    if (
      !canSend ||
      trimmed.length === 0 ||
      trimmed.length > CHAT_MESSAGE_MAX_LENGTH
    ) {
      return;
    }
    clearIdleTimer();
    onSend(trimmed);
    setDraft("");
    setEmojiOpen(false);
    onTypingChange?.(false);
  }, [canSend, clearIdleTimer, draft, onSend, onTypingChange]);

  const handleQuickThumbsUp = useCallback(() => {
    if (!canSend || isSending) return;
    clearIdleTimer();
    onSend("👍");
    setEmojiOpen(false);
    onTypingChange?.(false);
  }, [canSend, clearIdleTimer, isSending, onSend, onTypingChange]);

  const handleInsertEmoji = useCallback(
    (emoji: string) => {
      setDraft((prev) => {
        const next = `${prev}${emoji}`;
        return next.length <= CHAT_MESSAGE_MAX_LENGTH ? next : prev;
      });
      setEmojiOpen(false);
      textareaRef.current?.focus();
    },
    [],
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    } else if (e.key === "Escape" && replyingTo) {
      onCancelReply?.();
    }
  };

  if (!canSend) {
    return (
      <div className="flex items-center gap-2 border-t-2 border-border bg-brutal-yellow-soft px-4 py-3 text-xs font-semibold text-foreground">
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
      className="relative border-t-2 border-border bg-card p-3.5"
    >
      {replyingTo ? (
        <div
          data-testid="reply-preview-bar"
          className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border-2 border-border bg-brutal-yellow-soft px-3 py-2 text-xs brutal-shadow-xs"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Reply
              className="size-3.5 shrink-0 text-foreground"
              aria-hidden="true"
            />
            <p className="truncate font-medium text-foreground">
              {replyingTo.content}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="size-6 shrink-0 rounded-full text-foreground hover:bg-brutal-yellow"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      ) : null}

      {emojiOpen ? (
        <div
          role="menu"
          aria-label="Emoji picker"
          className="absolute bottom-16 left-3 z-20 grid grid-cols-6 gap-1 rounded-2xl border-2 border-border bg-card p-2 brutal-shadow-md"
        >
          {COMPOSER_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleInsertEmoji(emoji)}
              aria-label={`Insert ${emoji}`}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-lg transition-colors hover:bg-accent"
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex items-end gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setEmojiOpen((open) => !open)}
          aria-label="Insert emoji"
          title="Emoji"
          className="size-10 shrink-0 rounded-full"
        >
          <Smile className="size-5" />
        </Button>

        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            clearIdleTimer();
            if (next.trim().length > 0) {
              onTypingChange?.(true);
              idleTimerRef.current = setTimeout(() => {
                idleTimerRef.current = null;
                onTypingChange?.(false);
              }, TYPING_IDLE_MS);
            } else {
              onTypingChange?.(false);
            }
          }}
          onBlur={() => {
            clearIdleTimer();
            onTypingChange?.(false);
          }}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          placeholder="Aa"
          aria-label="Message input"
          className="max-h-36 min-h-10 flex-1 resize-none rounded-2xl border-2 border-border bg-background px-4 py-2 text-sm font-medium text-foreground placeholder:text-muted-foreground brutal-shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />

        {trimmedLength > 0 ? (
          <Button
            type="submit"
            size="icon"
            disabled={!canSubmit}
            aria-label="Send message"
            className="size-10 shrink-0 rounded-full"
          >
            <Send className="size-4" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={isSending}
            onClick={handleQuickThumbsUp}
            aria-label="Send thumbs up"
            title="Send thumbs up"
            className="size-10 shrink-0 rounded-full bg-brutal-yellow text-sidebar-accent-foreground hover:bg-brutal-yellow/90"
          >
            <ThumbsUp className="size-5" />
          </Button>
        )}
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
