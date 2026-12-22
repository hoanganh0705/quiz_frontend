import { getBookmarks } from "@/lib/api";

import type {
  CreateCollectionDto,
  UpdateCollectionDto,
  AddBookmarkDto,
  BulkAddBookmarksDto,
  BulkRemoveBookmarksDto,
} from "@/lib/api/generated/schemas";

export type {
  BookmarkControllerCreateCollectionResult,
  BookmarkControllerListCollectionsResult,
  BookmarkControllerListBookmarksInCollectionResult,
  BookmarkControllerUpdateCollectionResult,
  BookmarkControllerDeleteCollectionResult,
  BookmarkControllerAddBookmarkResult,
  BookmarkControllerAddBookmarksBulkResult,
  BookmarkControllerRemoveBookmarksBulkResult,
  BookmarkControllerGetBookmarkStatusResult,
  BookmarkControllerRemoveBookmarkResult,
} from "@/lib/api/generated/bookmarks/bookmarks";

export interface ListBookmarksParams {
  cursor?: string;
  limit?: number;
}

export interface ListCollectionsParams {
  cursor?: string;
  limit?: number;
}

export async function createCollection(payload: CreateCollectionDto) {
  const sdk = getBookmarks();
  const body: CreateCollectionDto = {
    name: payload.name,
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
  };
  return sdk.bookmarkControllerCreateCollection(body);
}

export async function listCollections() {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerListCollections();
}

/**
 * Resolves a single collection's metadata from `GET /bookmarks/collections`.
 * Note: `GET /bookmarks/collections/:collectionId` on the backend returns the
 * bookmarked quizzes inside the collection, not the collection metadata itself.
 */
export async function getCollection(collectionId: string) {
  const sdk = getBookmarks();
  const response = await sdk.bookmarkControllerListCollections();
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
  const sdk = getBookmarks();
  const body: UpdateCollectionDto = {
    ...(payload.name !== undefined ? { name: payload.name } : {}),
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
  };
  return sdk.bookmarkControllerUpdateCollection(collectionId, body);
}

export async function deleteCollection(collectionId: string) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerDeleteCollection(collectionId);
}

export async function addBookmark(
  collectionId: string,
  payload: AddBookmarkDto,
) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerAddBookmark(collectionId, payload);
}

export async function addBookmarksBulk(
  collectionId: string,
  payload: BulkAddBookmarksDto,
) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerAddBookmarksBulk(collectionId, payload);
}

export async function removeBookmarksBulk(
  collectionId: string,
  payload: BulkRemoveBookmarksDto,
) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerRemoveBookmarksBulk(collectionId, payload);
}

export async function removeBookmark(collectionId: string, quizId: string) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerRemoveBookmark(collectionId, quizId);
}

export async function getBookmarkStatus(quizId: string) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerGetBookmarkStatus(quizId);
}

export async function listBookmarksInCollection(collectionId: string) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerListBookmarksInCollection(collectionId);
}

export async function searchBookmarks(params: {
  q: string;
  cursor?: string;
  limit?: number;
}) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerSearchBookmarks(params);
}

export async function getRecentBookmarks(params?: {
  cursor?: string;
  limit?: number;
}) {
  const sdk = getBookmarks();
  return sdk.bookmarkControllerGetRecentBookmarks(params);
}
