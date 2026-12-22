"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";

import { isApiError } from "@/lib/api";
import { getUserCopy } from "@/lib/api/error-codes";
import { reviewFormSchema } from "@/lib/forms/presets";
import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";
import { cn } from "@/shared/utils/merge-class-names";

import { StarRatingInput } from "@/features/reviews/components/StarRatingInput";
import { useDeleteReview } from "@/features/reviews/hooks/useDeleteReview";
import { useEditReview } from "@/features/reviews/hooks/useEditReview";

import { ConfirmDialog } from "@/components/primitives";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";

import type { MyReviewDto } from "@/features/reviews/types";

export interface ReviewEditInlineProps {
  review: MyReviewDto;

  /**
   * "card" renders the standalone Your Review summary card (used in ReviewForm).
   * "embedded" renders compact Edit/Delete actions inside an existing ReviewItem card.
   */
  variant?: "card" | "embedded";

  onDeleted?: () => void;
  className?: string;
}

const MAX_COMMENT_LENGTH = 2000;

export function ReviewEditInline({
  review,
  variant = "card",
  onDeleted,
  className,
}: ReviewEditInlineProps): React.ReactElement | null {
  const toast = useToast();
  const reviewId = review.reviewId;
  const quizId = review.quizId;
  const initialRating = review.rating;
  const initialComment = review.comment ?? "";

  const [editing, setEditing] = useState(false);
  const [openedWithOutcome, setOpenedWithOutcome] = useState<unknown>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [draftRating, setDraftRating] = useState<number>(initialRating);
  const [draftComment, setDraftComment] = useState<string>(initialComment);
  const [fieldErrors, setFieldErrors] = useState<{
    rating?: string;
    comment?: string;
  }>({});

  const lastEditErrorRef = useRef<unknown>(null);
  const lastDeleteErrorRef = useRef<unknown>(null);

  const {
    update,
    isLoading: isUpdating,
    error: editError,
    lastOutcome: editOutcome,
    reset: resetEdit,
  } = useEditReview(quizId);

  const {
    remove,
    isLoading: isDeleting,
    error: deleteError,
    lastOutcome: deleteOutcome,
    reset: resetDelete,
  } = useDeleteReview(quizId);

  const isStaleOrForbidden =
    editOutcome?.kind === "stale" || editOutcome?.kind === "forbidden";
  const effectiveEditing =
    editing && !(editOutcome !== openedWithOutcome && isStaleOrForbidden);

  useEffect(() => {
    if (!editError) {
      lastEditErrorRef.current = null;
      return;
    }
    if (lastEditErrorRef.current === editError) return;
    lastEditErrorRef.current = editError;
    pushErrorToast(toast, editError, "Couldn't update review");
  }, [editError, toast]);

  useEffect(() => {
    if (!deleteError) {
      lastDeleteErrorRef.current = null;
      return;
    }
    if (lastDeleteErrorRef.current === deleteError) return;
    lastDeleteErrorRef.current = deleteError;
    pushErrorToast(toast, deleteError, "Couldn't delete review");
  }, [deleteError, toast]);

  useEffect(() => {
    if (
      deleteOutcome?.kind === "success" ||
      deleteOutcome?.kind === "not-found"
    ) {
      if (deleteOutcome.kind === "success") {
        toast.success("Review deleted");
      }
      onDeleted?.();
    }
  }, [deleteOutcome, onDeleted, toast]);

  const dialogOpen =
    confirmOpen &&
    deleteOutcome?.kind !== "success" &&
    deleteOutcome?.kind !== "not-found";

  const openEditor = () => {
    setDraftRating(initialRating);
    setDraftComment(initialComment);
    setFieldErrors({});
    setOpenedWithOutcome(editOutcome);
    resetEdit();
    setEditing(true);
  };

  if (!effectiveEditing) {
    const trimmedDraft = initialComment.trim();
    const editValid =
      draftRating >= 1 &&
      draftRating <= 5 &&
      draftComment.trim().length >= 1 &&
      draftComment.trim().length <= MAX_COMMENT_LENGTH &&
      (draftRating !== initialRating ||
        draftComment.trim() !== initialComment);

    const editErrorCopy =
      editError && isApiError(editError) ? getUserCopy(editError.code) : null;
    const deleteErrorCopy =
      deleteError && isApiError(deleteError)
        ? getUserCopy(deleteError.code)
        : null;

    if (variant === "embedded") {
      return (
        <>
          <div
            className={cn(
              "flex w-full flex-wrap items-center justify-between gap-2",
              className,
            )}
            data-testid={`review-edit-inline-${reviewId}`}
          >
            <div className="inline-flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Edit review"
                onClick={openEditor}
                className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                data-testid={`review-edit-open-${reviewId}`}
              >
                <Pencil size={13} aria-hidden="true" />
                Edit
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Delete review"
                onClick={() => {
                  resetDelete();
                  setConfirmOpen(true);
                }}
                className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-destructive"
                data-testid={`review-delete-open-${reviewId}`}
              >
                <Trash2 size={13} aria-hidden="true" />
                Delete
              </Button>
            </div>

            {editErrorCopy ? (
              <p
                role="alert"
                data-testid={`review-edit-inline-error-${reviewId}`}
                className="basis-full text-xs text-destructive"
              >
                {editErrorCopy.title}: {editErrorCopy.body}
              </p>
            ) : null}
            {deleteErrorCopy ? (
              <p
                role="alert"
                data-testid={`review-edit-inline-delete-error-${reviewId}`}
                className="basis-full text-xs text-destructive"
              >
                {deleteErrorCopy.title}: {deleteErrorCopy.body}
              </p>
            ) : null}
          </div>

          <ConfirmDialog
            open={dialogOpen}
            kind="destructive-permanent"
            entityLabel="your review"
            typedConfirmRequired
            typedOverride="delete"
            confirmLabel="Delete"
            onConfirm={() => {
              void remove();
            }}
            onCancel={() => setConfirmOpen(false)}
            loading={isDeleting}
            data-testid={`review-delete-confirm-${reviewId}`}
          />
        </>
      );
    }

    return (
      <>
        <div
          className={cn(
            "flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-xs",
            className,
          )}
          data-testid={`review-edit-inline-${reviewId}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-semibold text-foreground">
                Your review
              </p>
              <StarRatingInput
                value={initialRating}
                onValueChange={() => {}}
                disabled
                ariaLabel="Your rating"
              />
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Edit review"
                onClick={openEditor}
                className="size-8 text-muted-foreground hover:text-foreground"
                data-testid={`review-edit-open-${reviewId}`}
              >
                <Pencil size={15} aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Delete review"
                onClick={() => {
                  resetDelete();
                  setConfirmOpen(true);
                }}
                className="size-8 text-muted-foreground hover:text-destructive"
                data-testid={`review-delete-open-${reviewId}`}
              >
                <Trash2 size={15} aria-hidden="true" />
              </Button>
            </div>
          </div>
          <Textarea
            value={initialComment}
            readOnly
            rows={3}
            className="resize-none border-border/60 bg-muted/30"
            aria-label="Your review text"
            data-testid={`review-edit-inline-body-${reviewId}`}
          />
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-muted-foreground">
            <span>
              {trimmedDraft.length} / {MAX_COMMENT_LENGTH}
            </span>
          </div>
          {fieldErrors.rating ? (
            <p
              role="alert"
              data-testid={`review-edit-inline-rating-error-${reviewId}`}
              className="text-xs text-destructive"
            >
              {fieldErrors.rating}
            </p>
          ) : null}
          {fieldErrors.comment ? (
            <p
              role="alert"
              data-testid={`review-edit-inline-comment-error-${reviewId}`}
              className="text-xs text-destructive"
            >
              {fieldErrors.comment}
            </p>
          ) : null}
          {editErrorCopy ? (
            <p
              role="alert"
              data-testid={`review-edit-inline-error-${reviewId}`}
              className="text-xs text-destructive"
            >
              {editErrorCopy.title}: {editErrorCopy.body}
            </p>
          ) : null}
          {deleteErrorCopy ? (
            <p
              role="alert"
              data-testid={`review-edit-inline-delete-error-${reviewId}`}
              className="text-xs text-destructive"
            >
              {deleteErrorCopy.title}: {deleteErrorCopy.body}
            </p>
          ) : null}
        </div>

        <ConfirmDialog
          open={dialogOpen}
          kind="destructive-permanent"
          entityLabel="your review"
          typedConfirmRequired
          typedOverride="delete"
          confirmLabel="Delete"
          onConfirm={() => {
            void remove();
          }}
          onCancel={() => setConfirmOpen(false)}
          loading={isDeleting}
          data-testid={`review-delete-confirm-${reviewId}`}
        />
        <span
          className="sr-only"
          data-testid={`review-edit-inline-validity-${reviewId}`}
          data-valid={editValid}
        >
          {editValid ? "edits" : "no-edits"}
        </span>
      </>
    );
  }

  const trimmed = draftComment.trim();
  const tooLong = trimmed.length > MAX_COMMENT_LENGTH;
  const empty = trimmed.length === 0;

  const handleEditSave = async () => {
    const parsed = reviewFormSchema.safeParse({
      rating: draftRating,
      comment: trimmed,
    });
    if (!parsed.success) {
      const errs: { rating?: string; comment?: string } = {};
      for (const issue of parsed.error.issues) {
        const p = issue.path[0];
        if (p === "rating") errs.rating = issue.message;
        if (p === "comment") errs.comment = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    const ok = await update({
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    });
    if (ok) {
      setEditing(false);
      toast.success("Review updated");
    }
  };

  const editErrorCopy =
    editError && isApiError(editError) ? getUserCopy(editError.code) : null;

  return (
    <div
      className={cn(
        variant === "embedded"
          ? "flex w-full flex-col gap-3 border-t border-border/70 pt-3"
          : "flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-xs",
        className,
      )}
      data-testid={`review-edit-inline-editing-${reviewId}`}
    >
      <StarRatingInput
        value={draftRating}
        onValueChange={(next) => {
          setDraftRating(next);
          if (fieldErrors.rating) {
            setFieldErrors((prev) => ({ ...prev, rating: undefined }));
          }
        }}
        ariaLabel="Edit your rating"
      />
      {fieldErrors.rating ? (
        <p
          role="alert"
          data-testid={`review-edit-inline-rating-error-${reviewId}`}
          className="text-xs text-destructive"
        >
          {fieldErrors.rating}
        </p>
      ) : null}
      <Textarea
        value={draftComment}
        onChange={(e) => {
          setDraftComment(e.currentTarget.value);
          if (fieldErrors.comment) {
            setFieldErrors((prev) => ({ ...prev, comment: undefined }));
          }
          if (editError) resetEdit();
        }}
        rows={4}
        maxLength={MAX_COMMENT_LENGTH}
        disabled={isUpdating}
        data-testid={`review-edit-inline-body-${reviewId}`}
      />
      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
        <span
          className={cn(
            tooLong || empty ? "text-destructive" : "text-muted-foreground",
          )}
          aria-live="polite"
        >
          {trimmed.length} / {MAX_COMMENT_LENGTH}
        </span>
        {editErrorCopy ? (
          <span
            role="alert"
            data-testid={`review-edit-inline-error-${reviewId}`}
            className="font-sans text-destructive"
          >
            {editErrorCopy.title}
          </span>
        ) : null}
      </div>
      {fieldErrors.comment ? (
        <p
          role="alert"
          data-testid={`review-edit-inline-comment-error-${reviewId}`}
          className="text-xs text-destructive"
        >
          {fieldErrors.comment}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setEditing(false);
            setDraftRating(initialRating);
            setDraftComment(initialComment);
            setFieldErrors({});
          }}
          disabled={isUpdating}
          data-testid={`review-edit-inline-cancel-${reviewId}`}
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={
            isUpdating ||
            empty ||
            tooLong ||
            (draftRating === initialRating && trimmed === initialComment)
          }
          aria-busy={isUpdating || undefined}
          onClick={() => {
            void handleEditSave();
          }}
          data-testid={`review-edit-inline-save-${reviewId}`}
        >
          {isUpdating ? (
            <Loader2
              className="mr-1.5 animate-spin motion-reduce:animate-none"
              size={14}
              aria-hidden="true"
            />
          ) : null}
          Save
        </Button>
      </div>
    </div>
  );
}
