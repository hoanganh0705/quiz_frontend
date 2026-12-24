import {
  bookmarkControllerAddBookmark,
  bookmarkControllerAddBookmarksBulk,
  bookmarkControllerCreateCollection,
  bookmarkControllerDeleteCollection,
  bookmarkControllerGetBookmarkStatus,
  bookmarkControllerGetRecentBookmarks,
  bookmarkControllerListBookmarksInCollection,
  bookmarkControllerListCollections,
  bookmarkControllerRemoveBookmark,
  bookmarkControllerRemoveBookmarksBulk,
  bookmarkControllerSearchBookmarks,
  bookmarkControllerUpdateCollection,
} from "@/lib/api/generated/hooks/bookmarks/bookmarks";

import type {
  AddBookmarkDto,
  BulkAddBookmarksDto,
  BulkRemoveBookmarksDto,
  CreateCollectionDto,
  UpdateCollectionDto,
} from "@/lib/api/generated/schemas";

export type BookmarkControllerCreateCollectionResult = Awaited<
  ReturnType<typeof bookmarkControllerCreateCollection>
>;
export type BookmarkControllerListCollectionsResult = Awaited<
  ReturnType<typeof bookmarkControllerListCollections>
>;
export type BookmarkControllerListBookmarksInCollectionResult = Awaited<
  ReturnType<typeof bookmarkControllerListBookmarksInCollection>
>;
export type BookmarkControllerUpdateCollectionResult = Awaited<
  ReturnType<typeof bookmarkControllerUpdateCollection>
>;
export type BookmarkControllerDeleteCollectionResult = Awaited<
  ReturnType<typeof bookmarkControllerDeleteCollection>
>;
export type BookmarkControllerAddBookmarkResult = Awaited<
  ReturnType<typeof bookmarkControllerAddBookmark>
>;
export type BookmarkControllerAddBookmarksBulkResult = Awaited<
  ReturnType<typeof bookmarkControllerAddBookmarksBulk>
>;
export type BookmarkControllerRemoveBookmarksBulkResult = Awaited<
  ReturnType<typeof bookmarkControllerRemoveBookmarksBulk>
>;
export type BookmarkControllerGetBookmarkStatusResult = Awaited<
  ReturnType<typeof bookmarkControllerGetBookmarkStatus>
>;
export type BookmarkControllerRemoveBookmarkResult = Awaited<
  ReturnType<typeof bookmarkControllerRemoveBookmark>
>;

export interface ListBookmarksParams {
  cursor?: string;
  limit?: number;
}

export interface ListCollectionsParams {
  cursor?: string;
  limit?: number;
}

export async function createCollection(payload: CreateCollectionDto) {
  const body: CreateCollectionDto = {
    name: payload.name,
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
  };
  return bookmarkControllerCreateCollection(body);
}

export async function listCollections() {
  return bookmarkControllerListCollections();
}

/**
 * Resolves a single collection's metadata from `GET /bookmarks/collections`.
 * Note: `GET /bookmarks/collections/:collectionId` on the backend returns the
 * bookmarked quizzes inside the collection, not the collection metadata itself.
 */
export async function getCollection(collectionId: string) {
  const response = await bookmarkControllerListCollections();
  const items = (
    response as unknown as {
      data?: { items?: Array<Record<string, unknown>> };
    }
  )?.data?.items;

  if (!Array.isArray(items)) {
    return null;
  }

  return (
    items.find(
      (item) =>
        item.collectionId === collectionId ||
        item.id === collectionId,
    ) ?? null
  );
}

export async function updateCollection(
  collectionId: string,
  payload: UpdateCollectionDto,
) {
  const body: UpdateCollectionDto = {
    ...(payload.name !== undefined ? { name: payload.name } : {}),
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
  };
  return bookmarkControllerUpdateCollection(collectionId, body);
}

export async function deleteCollection(collectionId: string) {
  return bookmarkControllerDeleteCollection(collectionId);
}

export async function addBookmark(
  collectionId: string,
  payload: AddBookmarkDto,
) {
  return bookmarkControllerAddBookmark(collectionId, payload);
}

export async function addBookmarksBulk(
  collectionId: string,
  payload: BulkAddBookmarksDto,
) {
  return bookmarkControllerAddBookmarksBulk(collectionId, payload);
}

export async function removeBookmarksBulk(
  collectionId: string,
  payload: BulkRemoveBookmarksDto,
) {
  return bookmarkControllerRemoveBookmarksBulk(collectionId, payload);
}

export async function removeBookmark(collectionId: string, quizId: string) {
  return bookmarkControllerRemoveBookmark(collectionId, quizId);
}

export async function getBookmarkStatus(quizId: string) {
  return bookmarkControllerGetBookmarkStatus(quizId);
}

export async function listBookmarksInCollection(collectionId: string) {
  return bookmarkControllerListBookmarksInCollection(collectionId);
}

export async function searchBookmarks(params: {
  q: string;
  cursor?: string;
  limit?: number;
}) {
  return bookmarkControllerSearchBookmarks(params);
}

export async function getRecentBookmarks(params?: {
  cursor?: string;
  limit?: number;
}) {
  return bookmarkControllerGetRecentBookmarks(params);
}
