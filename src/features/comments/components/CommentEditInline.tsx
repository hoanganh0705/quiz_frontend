"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/shared/utils/merge-class-names";

import { useDeleteComment } from "@/features/comments/hooks/useDeleteComment";
import { useEditComment } from "@/features/comments/hooks/useEditComment";

import { ConfirmDialog } from "@/components/primitives/ConfirmDialog/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";

export interface CommentEditInlineProps {
  commentId: string;
  quizId?: string;
  initialBody: string;

  parentCommentId?: string | null;

  isOwner: boolean;

  maxLength?: number;

  onDeleted?: () => void;

  className?: string;
}

export function CommentEditInline({
  commentId,
  quizId,
  initialBody,
  parentCommentId = null,
  isOwner,
  maxLength = 2000,
  onDeleted,
  className,
}: CommentEditInlineProps) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [draftBody, setDraftBody] = useState(initialBody);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const lastEditErrorRef = useRef<unknown>(null);
  const lastDeleteErrorRef = useRef<unknown>(null);

  const {
    editComment,
    isLoading: isEditing,
    error: editError,
  } = useEditComment(commentId, { quizId });

  const {
    deleteComment,
    isLoading: isDeleting,
    error: deleteError,
  } = useDeleteComment(commentId, {
    quizId,
    parentId: parentCommentId,
  });

  useEffect(() => {
    if (!editError) {
      lastEditErrorRef.current = null;
      return;
    }
    if (lastEditErrorRef.current === editError) return;
    lastEditErrorRef.current = editError;
    pushErrorToast(toast, editError, "Couldn't update comment");
  }, [editError, toast]);

  useEffect(() => {
    if (!deleteError) {
      lastDeleteErrorRef.current = null;
      return;
    }
    if (lastDeleteErrorRef.current === deleteError) return;
    lastDeleteErrorRef.current = deleteError;
    pushErrorToast(toast, deleteError, "Couldn't delete comment");
  }, [deleteError, toast]);

  if (!isOwner) return null;

  const trimmed = draftBody.trim();
  const editValid =
    trimmed.length >= 1 &&
    trimmed.length <= maxLength &&
    trimmed !== initialBody;

  const handleSave = async () => {
    const ok = await editComment({ body: trimmed });
    if (ok) {
      setEditing(false);
      toast.success("Comment updated");
    }
  };

  const handleConfirmDelete = async () => {
    const ok = await deleteComment();
    if (ok) {
      setConfirmOpen(false);
      toast.success("Comment deleted");
      onDeleted?.();
    }
  };

  const editErrorCopy =
    editError && isApiError(editError) ? getUserCopy(editError.code) : null;
  const deleteErrorCopy =
    deleteError && isApiError(deleteError)
      ? getUserCopy(deleteError.code)
      : null;

  if (editing) {
    return (
      <div
        className={cn(
          "basis-full w-full mt-2 flex flex-col gap-2 rounded-2xl border border-border bg-muted/35 p-3",
          className,
        )}
        data-testid={`comment-edit-${commentId}`}
      >
        <Textarea
          data-testid={`comment-edit-body-${commentId}`}
          value={draftBody}
          onChange={(e) => setDraftBody(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing &&
              editValid &&
              !isEditing
            ) {
              e.preventDefault();
              void handleSave();
            }
          }}
          rows={3}
          maxLength={maxLength}
          disabled={isEditing}
          autoFocus
          className="rounded-xl bg-background text-sm"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono text-muted-foreground tabular-nums">
            {trimmed.length} / {maxLength}
          </span>
          {editErrorCopy ? (
            <span
              role="alert"
              data-testid={`comment-edit-error-${commentId}`}
              className="font-sans text-xs text-destructive"
            >
              {editErrorCopy.title}
            </span>
          ) : null}
          <div className="ml-auto flex gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(false);
                setDraftBody(initialBody);
              }}
              disabled={isEditing}
              className="h-7 px-2.5 text-xs"
              data-testid={`comment-edit-cancel-${commentId}`}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!editValid || isEditing}
              onClick={handleSave}
              aria-busy={isEditing || undefined}
              className="h-7 px-3 text-xs"
              data-testid={`comment-edit-save-${commentId}`}
            >
              {isEditing ? (
                <Loader2
                  className="mr-1.5 animate-spin motion-reduce:animate-none"
                  size={12}
                  aria-hidden="true"
                />
              ) : null}
              Save
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className={cn("inline-flex items-center gap-3", className)}
        data-testid={`comment-edit-actions-${commentId}`}
      >
        <button
          type="button"
          aria-label="Edit comment"
          onClick={() => {
            setDraftBody(initialBody);
            setEditing(true);
          }}
          className="font-semibold text-muted-foreground hover:text-foreground hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
          data-testid={`comment-edit-open-${commentId}`}
        >
          Edit
        </button>
        <button
          type="button"
          aria-label="Delete comment"
          onClick={() => setConfirmOpen(true)}
          className="font-semibold text-muted-foreground hover:text-destructive hover:underline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
          data-testid={`comment-delete-open-${commentId}`}
        >
          Delete
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        kind="destructive-permanent"
        entityLabel="this comment"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
        loading={isDeleting}
        data-testid={`comment-delete-confirm-${commentId}`}
      />

      {deleteErrorCopy ? (
        <p
          role="alert"
          data-testid={`comment-delete-error-${commentId}`}
          className="basis-full text-xs text-destructive"
        >
          {deleteErrorCopy.title}: {deleteErrorCopy.body}
        </p>
      ) : null}
    </>
  );
}
