"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Loader2, Send } from "lucide-react";

import { isApiError } from "@/lib/api";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/shared/utils/merge-class-names";

import { useCreateComment } from "@/features/comments/hooks/useCreateComment";
import { REPLY_CAP } from "@/features/comments/types";

import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";

export interface CommentReplyFormProps {
  quizId: string;

  /** Comment ID where the reply will be attached (always the root thread ID in 2-level threads). */
  parentCommentId: string;

  /** Unique ID of the comment whose "Reply" button owns this form (defaults to parentCommentId). */
  targetCommentId?: string;

  /** Display name of the comment author being replied to. */
  replyToAuthorName?: string;

  /** Username handle of the comment author being replied to (prefilled as `@username ` when prefillMention is true). */
  replyToUsername?: string;

  /** Whether to prefill `@replyToUsername ` when opening the reply form (used for depth-1 replies). */
  prefillMention?: boolean;

  /** Whether to show "Be the first to reply" when repliesCount === 0 (top-level only). */
  useEmptyPrompt?: boolean;

  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;

  onReplied?: () => void;

  disabled?: boolean;

  repliesCount?: number;

  className?: string;
}

const MAX_REPLY_LENGTH = 1000;
const REPLY_COOLDOWN_LABEL = "Thread limit reached";

export function CommentReplyForm({
  quizId,
  parentCommentId,
  targetCommentId,
  replyToAuthorName,
  replyToUsername,
  prefillMention = false,
  useEmptyPrompt = true,
  isOpen: controlledOpen,
  onOpenChange,
  onReplied,
  disabled = false,
  repliesCount = 0,
  className,
}: CommentReplyFormProps) {
  const formKey = targetCommentId ?? parentCommentId;
  const mentionPrefix =
    prefillMention && replyToUsername ? `@${replyToUsername} ` : "";
  const titleId = useId();
  const toast = useToast();
  const lastErrorRef = useRef<unknown>(null);

  const openButtonRef = useRef<HTMLButtonElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingRefocusRef = useRef<boolean>(false);

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? Boolean(controlledOpen) : uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const handleOpenButtonMount = useCallback(
    (node: HTMLButtonElement | null) => {
      openButtonRef.current = node;
      if (node && pendingRefocusRef.current) {
        pendingRefocusRef.current = false;
        node.focus();
      }
    },
    [],
  );

  const [body, setBody] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    if (mentionPrefix && body.length === 0) {
      setBody(mentionPrefix);
    }
    const el = textareaRef.current;
    if (el) {
      el.focus();
      const end = (body.length > 0 ? body : mentionPrefix).length;
      el.setSelectionRange(end, end);
    }
    // Only run when the form transitions to open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const replyCount = repliesCount;
  const atCap = replyCount >= REPLY_CAP;

  const { createComment, isLoading, error, errorCopy, resetError } =
    useCreateComment(quizId);

  useEffect(() => {
    if (!error) {
      lastErrorRef.current = null;
      return;
    }
    if (lastErrorRef.current === error) return;
    lastErrorRef.current = error;
    pushErrorToast(toast, error, "Couldn't post reply");
  }, [error, toast]);

  const handleBodyChange = (next: string) => {
    setBody(next);
    if (error) resetError();
  };

  if (disabled) return null;

  const trimmed = body.trim();
  const tooLong = trimmed.length > MAX_REPLY_LENGTH;
  const empty =
    trimmed.length === 0 ||
    (mentionPrefix.length > 0 && trimmed === mentionPrefix.trim());
  const submitDisabled = empty || tooLong || isLoading || atCap;

  const handleSubmit = async () => {
    if (submitDisabled) return;
    const result = await createComment({
      body: trimmed,
      parentId: parentCommentId,
    });
    if (result) {
      setBody("");
      resetError();
      setOpen(false);
      toast.success("Reply posted");
      onReplied?.();
    }
  };

  if (!isOpen) {
    const ctaLabel =
      useEmptyPrompt && replyCount === 0 ? "Be the first to reply" : "Reply";
    return (
      <button
        ref={handleOpenButtonMount}
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "font-semibold text-muted-foreground hover:text-foreground hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs",
          className,
        )}
        data-testid={`comment-reply-open-${formKey}`}
        aria-label={ctaLabel}
      >
        {ctaLabel}
      </button>
    );
  }

  const showCapBanner = atCap;
  const showReplyLimitError =
    error && isApiError(error) && error.code === "COMMENT_REPLY_LIMIT_EXCEEDED";
  const showOtherError = error && errorCopy && !showReplyLimitError;

  return (
    <div
      className={cn(
        "basis-full w-full mt-2 flex flex-col gap-2 rounded-2xl border border-border bg-muted/35 p-3",
        className,
      )}
      data-testid={`comment-reply-form-${formKey}`}
      aria-labelledby={titleId}
    >
      <label
        id={titleId}
        htmlFor={`comment-reply-body-${formKey}`}
        className="sr-only"
      >
        Reply to this comment
      </label>
      <Textarea
        ref={textareaRef}
        id={`comment-reply-body-${formKey}`}
        data-testid={`comment-reply-body-${formKey}`}
        value={body}
        onChange={(e) => handleBodyChange(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void handleSubmit();
          }
        }}
        placeholder={
          replyToAuthorName
            ? `Reply to ${replyToAuthorName}…`
            : "Write a reply…"
        }
        rows={2}
        maxLength={MAX_REPLY_LENGTH}
        disabled={atCap || isLoading}
        autoFocus
        className="rounded-xl bg-background text-sm"
      />

      {showCapBanner ? (
        <div
          role="status"
          data-testid={`comment-reply-cap-${formKey}`}
          className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 shrink-0"
            size={14}
            aria-hidden="true"
          />
          <span>
            {REPLY_COOLDOWN_LABEL}. This thread has reached its
            {` ${replyCount} `}
            reply limit.
          </span>
        </div>
      ) : null}

      {showReplyLimitError ? (
        <div
          role="alert"
          data-testid={`comment-reply-server-cap-${formKey}`}
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive"
        >
          <AlertTriangle
            className="mt-0.5 shrink-0"
            size={14}
            aria-hidden="true"
          />
          <span>{errorCopy?.body}</span>
        </div>
      ) : null}

      {showOtherError && errorCopy ? (
        <div
          role="alert"
          data-testid={`comment-reply-error-${formKey}`}
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive"
        >
          <AlertTriangle
            className="mt-0.5 shrink-0"
            size={14}
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">{errorCopy.title}</p>
            <p>{errorCopy.body}</p>
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-xs font-mono tabular-nums",
            tooLong ? "text-destructive" : "text-muted-foreground",
          )}
          aria-live="polite"
        >
          {trimmed.length} / {MAX_REPLY_LENGTH}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setBody("");
              resetError();
              setOpen(false);

              pendingRefocusRef.current = true;
            }}
            disabled={isLoading}
            className="h-7 px-2.5 text-xs"
            data-testid={`comment-reply-cancel-${formKey}`}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={submitDisabled}
            onClick={handleSubmit}
            aria-busy={isLoading || undefined}
            className="h-7 px-3 text-xs"
            data-testid={`comment-reply-submit-${formKey}`}
            title={atCap ? REPLY_COOLDOWN_LABEL : undefined}
          >
            {isLoading ? (
              <Loader2
                className="mr-1.5 animate-spin motion-reduce:animate-none"
                size={12}
                aria-hidden="true"
              />
            ) : (
              <Send className="mr-1.5" size={12} aria-hidden="true" />
            )}
            {atCap ? REPLY_COOLDOWN_LABEL : "Reply"}
          </Button>
        </div>
      </div>
    </div>
  );
}
