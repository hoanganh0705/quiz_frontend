import type {
  BookmarkedQuizResponseDto,
  BulkAddBookmarksResponseDto,
  BulkRemoveBookmarksResponseDto,
} from "@/lib/api/generated/schemas";

export type CollectionQuiz = Omit<
  BookmarkedQuizResponseDto,
  "quizImageUrl" | "notes"
> & {
  id: string;
  quizImageUrl: string | null;
  notes: string | null;
  addedAt: string;
};

export function toCollectionQuiz(
  dto: BookmarkedQuizResponseDto,
): CollectionQuiz {
  return {
    ...dto,
    id: dto.bookmarkId,
    quizImageUrl: dto.quizImageUrl ?? null,
    notes: dto.notes ?? null,
    addedAt: dto.bookmarkedAt,
  };
}

export interface BulkOperationResult {
  index: number;
  quizId: string;
  status: "success" | "error";
  code: number;
  message: string;
}

export type BulkAddResult = BulkAddBookmarksResponseDto & {
  totalRequested: number;
};

export type BulkRemoveResult = BulkRemoveBookmarksResponseDto & {
  totalRequested: number;
};

export function collectionQuizzesKey(collectionId: string) {
  return ["bookmark-collections", "detail", collectionId, "quizzes"] as const;
}

export const BULK_OPERATION_MAX_ITEMS = 100;
