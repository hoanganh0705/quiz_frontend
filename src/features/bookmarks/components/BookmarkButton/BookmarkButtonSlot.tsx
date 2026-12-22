"use client";

import { useCallback } from "react";
import type { MouseEvent } from "react";

import { Bookmark } from "lucide-react";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import {
  BookmarkButton,
  type BookmarkButtonVariant,
} from "@/features/bookmarks/components/BookmarkButton";
import { useBookmarkCollections } from "@/features/bookmarks/hooks/use-bookmark-collections";
import { useUnbookmarkQuiz } from "@/features/bookmarks/hooks/use-unbookmark-quiz";
import { getBookmarkMutationErrorState } from "@/features/bookmarks/utils";
import { useIsBookmarked } from "@/features/quizzes/hooks/useIsBookmarked";

import { Button } from "@/components/ui/Button";

import { cn } from "@/shared/utils/merge-class-names";

import { BookmarkCollectionPicker } from "./BookmarkCollectionPicker";

const DETAIL_BUTTON_CLASS =
  "h-9 min-w-28 px-4 text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const ICON_BUTTON_CLASS =
  "h-9 w-9 p-0 bg-transparent text-muted-foreground hover:bg-default/10 hover:text-default";

export type BookmarkButtonSlotVariant = "card" | "detail";

export interface BookmarkButtonSlotProps {
  quizId: string;
  variant?: BookmarkButtonSlotVariant;
  className?: string;
}

export function BookmarkButtonSlot({
  quizId,
  variant = "card",
  className,
}: BookmarkButtonSlotProps): React.ReactElement {
  const { isAuthenticated } = useAuthState();
  const { isLoading: collectionsLoading } = useBookmarkCollections();
  const { isBookmarked, isLoading: membershipLoading } =
    useIsBookmarked(quizId);
  const {
    isPending: isUnbookmarkPending,
    lastError: unbookmarkError,
    lastOutcome: unbookmarkOutcome,
    unbookmark,
  } = useUnbookmarkQuiz(quizId);

  const buttonVariant: BookmarkButtonVariant =
    variant === "detail" ? "iconWithLabel" : "icon";

  const unbookmarkErrorState = unbookmarkError
    ? getBookmarkMutationErrorState(unbookmarkError, unbookmarkOutcome)
    : null;

  const handleSlotClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (variant !== "card") return;
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[data-testid^="bookmark-button"]')) {
        event.stopPropagation();
        event.preventDefault();
      }
    },
    [variant],
  );

  if (!isAuthenticated) {
    return (
      <div
        className={cn("inline-flex", className)}
        data-testid="bookmark-button-slot"
        data-state="resolved"
        data-variant={variant}
        data-authenticated="false"
        data-bookmarked="false"
        onClick={handleSlotClick}
      >
        <BookmarkButton
          isBookmarked={false}
          isLoading={false}
          isAuthenticated={false}
          isPending={false}
          errorState={null}
          onToggle={() => {}}
          variant={buttonVariant}
        />
      </div>
    );
  }

  if (collectionsLoading || membershipLoading) {
    return (
      <div
        className={cn("inline-flex", className)}
        data-testid="bookmark-button-slot"
        data-state="loading"
        data-variant={variant}
        data-authenticated="true"
        onClick={handleSlotClick}
      >
        <BookmarkButton
          isBookmarked={false}
          isLoading
          isAuthenticated
          isPending={false}
          errorState={null}
          onToggle={() => {}}
          variant={buttonVariant}
        />
      </div>
    );
  }

  const isDetail = variant === "detail";

  if (isBookmarked) {
    return (
      <div
        className={cn("inline-flex", className)}
        data-testid="bookmark-button-slot"
        data-state="resolved"
        data-variant={variant}
        data-authenticated="true"
        data-bookmarked="true"
        onClick={handleSlotClick}
      >
        <BookmarkButton
          isBookmarked
          isLoading={false}
          isAuthenticated
          isPending={isUnbookmarkPending}
          errorState={unbookmarkErrorState}
          onToggle={() => {
            void unbookmark();
          }}
          variant={buttonVariant}
        />
      </div>
    );
  }

  return (
    <div
      className={cn("inline-flex", className)}
      data-testid="bookmark-button-slot"
      data-state="resolved"
      data-variant={variant}
      data-authenticated="true"
      data-bookmarked="false"
      onClick={handleSlotClick}
    >
      <BookmarkCollectionPicker
        quizId={quizId}
        trigger={
          <Button
            type="button"
            variant={isDetail ? "outline" : "ghost"}
            size={isDetail ? "default" : "icon"}
            aria-label={!isDetail ? "Save to collection" : undefined}
            data-testid="bookmark-button-not-bookmarked"
            data-bookmarked="false"
            data-bookmark-trigger="true"
            className={cn(isDetail ? DETAIL_BUTTON_CLASS : ICON_BUTTON_CLASS)}
          >
            <Bookmark
              aria-hidden="true"
              className={cn(
                isDetail ? "mr-2 h-4 w-4" : "h-4 w-4",
                "text-muted-foreground",
              )}
            />
            {isDetail ? "Bookmark" : null}
          </Button>
        }
      />
    </div>
  );
}
