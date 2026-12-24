import type {
  bookmarkControllerAddBookmark,
  bookmarkControllerCreateCollection,
  bookmarkControllerDeleteCollection,
  bookmarkControllerListBookmarksInCollection,
  bookmarkControllerListCollections,
  bookmarkControllerRemoveBookmark,
  bookmarkControllerUpdateCollection,
} from "@/lib/api/generated/hooks/bookmarks/bookmarks";
import type { BookmarkCollectionResponseDto } from "@/lib/api/generated/schemas";

export type {
  AddBookmarkDto,
  BookmarkCollectionResponseDto,
  BookmarkedQuizResponseDto,
  BulkAddBookmarksDto,
  BulkRemoveBookmarksDto,
  CreateCollectionDto,
  UpdateCollectionDto,
} from "@/lib/api/generated/schemas";

export type BookmarkControllerAddBookmarkResult = Awaited<
  ReturnType<typeof bookmarkControllerAddBookmark>
>;
export type BookmarkControllerCreateCollectionResult = Awaited<
  ReturnType<typeof bookmarkControllerCreateCollection>
>;
export type BookmarkControllerDeleteCollectionResult = Awaited<
  ReturnType<typeof bookmarkControllerDeleteCollection>
>;
export type BookmarkControllerListBookmarksInCollectionResult = Awaited<
  ReturnType<typeof bookmarkControllerListBookmarksInCollection>
>;
export type BookmarkControllerListCollectionsResult = Awaited<
  ReturnType<typeof bookmarkControllerListCollections>
>;
export type BookmarkControllerRemoveBookmarkResult = Awaited<
  ReturnType<typeof bookmarkControllerRemoveBookmark>
>;
export type BookmarkControllerUpdateCollectionResult = Awaited<
  ReturnType<typeof bookmarkControllerUpdateCollection>
>;

export const PRESET_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#6b7280",
] as const;

export type PresetColor = (typeof PRESET_COLORS)[number];

export type BookmarkCollection = BookmarkCollectionResponseDto & {
  id: string;
  color?: string | null;
};

export function toBookmarkCollection(
  dto: BookmarkCollectionResponseDto,
): BookmarkCollection {
  return {
    ...dto,
    id: dto.collectionId,
    color: (dto as { color?: string | null }).color ?? null,
  };
}

function hashStringToIndex(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash) % PRESET_COLORS.length;
}

export interface CollectionColorClasses {
  readonly badgeBg: string;
  readonly iconText: string;
  readonly accentBar: string;
}

const colorClasses = (
  badgeBg: string,
  iconText: string,
  accentBar: string,
): CollectionColorClasses => ({ badgeBg, iconText, accentBar });

const DEFAULT_COLLECTION_COLOR_CLASSES = colorClasses(
  "bg-brand/15",
  "text-brand",
  "bg-brand",
);

const PRESET_COLOR_CLASS_MAP: Readonly<Record<string, CollectionColorClasses>> = {
  "#ef4444": colorClasses("bg-red-500/15", "text-red-500", "bg-red-500"),
  "#f97316": colorClasses("bg-orange-500/15", "text-orange-500", "bg-orange-500"),
  "#eab308": colorClasses("bg-amber-500/15", "text-amber-500", "bg-amber-500"),
  "#22c55e": colorClasses("bg-emerald-500/15", "text-emerald-500", "bg-emerald-500"),
  "#14b8a6": colorClasses("bg-teal-500/15", "text-teal-500", "bg-teal-500"),
  "#3b82f6": colorClasses("bg-blue-500/15", "text-blue-500", "bg-blue-500"),
  "#8b5cf6": colorClasses("bg-violet-500/15", "text-violet-500", "bg-violet-500"),
  "#ec4899": colorClasses("bg-pink-500/15", "text-pink-500", "bg-pink-500"),
  "#6b7280": colorClasses("bg-muted", "text-muted-foreground", "bg-muted-foreground"),
};

export function getCollectionColor(collection: BookmarkCollection): string {
  if (typeof collection.color === "string" && collection.color.length > 0) {
    return collection.color;
  }
  return PRESET_COLORS[hashStringToIndex(collection.collectionId)];
}

export function getCollectionColorClasses(
  collection: BookmarkCollection,
): CollectionColorClasses {
  const resolved = getCollectionColor(collection).trim().toLowerCase();
  return PRESET_COLOR_CLASS_MAP[resolved] ?? DEFAULT_COLLECTION_COLOR_CLASSES;
}

export {
  BULK_OPERATION_MAX_ITEMS,
  collectionQuizzesKey,
  toCollectionQuiz,
} from "./collection-detail.types";
export type {
  BulkAddResult,
  BulkOperationResult,
  BulkRemoveResult,
  CollectionQuiz,
} from "./collection-detail.types";
