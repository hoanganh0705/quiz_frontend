import {
  addBookmarksBulk,
  removeBookmarksBulk,
} from "@/features/bookmarks/api";
import { BULK_OPERATION_MAX_ITEMS } from "@/features/bookmarks/types";

import type {
  BulkAddBookmarksDto,
  BulkRemoveBookmarksDto,
} from "@/lib/api/generated/schemas";
import type {
  BulkAddResult,
  BulkOperationResult,
  BulkRemoveResult,
} from "@/features/bookmarks/types";

export class BulkOperationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BulkOperationValidationError";
  }
}

function validateBulkOperation(quizIds: string[]): void {
  if (quizIds.length < 1) {
    throw new BulkOperationValidationError("At least 1 quiz ID is required");
  }
  if (quizIds.length > BULK_OPERATION_MAX_ITEMS) {
    throw new BulkOperationValidationError(
      `Maximum ${BULK_OPERATION_MAX_ITEMS} quiz IDs allowed per operation`,
    );
  }
}

function buildBulkAddResults(
  quizIds: string[],
  response: { addedCount: number },
): BulkOperationResult[] {
  const results: BulkOperationResult[] = [];
  const successCount = Math.min(response.addedCount, quizIds.length);
  const skipCount = quizIds.length - successCount;

  for (let i = 0; i < quizIds.length; i++) {
    const isSuccess = i < successCount;
    results.push({
      index: i,
      quizId: quizIds[i],
      status: isSuccess ? "success" : "error",
      code: isSuccess ? 200 : 409,
      message: isSuccess ? "Added to collection" : "Quiz already in collection",
    });
  }

  for (let i = quizIds.length - skipCount; i < quizIds.length; i++) {
    results[i] = {
      index: i,
      quizId: quizIds[i],
      status: "error",
      code: 409,
      message: "Quiz already in collection",
    };
  }

  return results;
}

function buildBulkRemoveResults(
  quizIds: string[],
  response: { removedCount: number },
): BulkOperationResult[] {
  const results: BulkOperationResult[] = [];
  const successCount = Math.min(response.removedCount, quizIds.length);
  const skipCount = quizIds.length - successCount;

  for (let i = 0; i < quizIds.length; i++) {
    const isSuccess = i < successCount;
    results.push({
      index: i,
      quizId: quizIds[i],
      status: isSuccess ? "success" : "error",
      code: isSuccess ? 200 : 404,
      message: isSuccess ? "Removed from collection" : "Quiz not in collection",
    });
  }

  for (let i = quizIds.length - skipCount; i < quizIds.length; i++) {
    results[i] = {
      index: i,
      quizId: quizIds[i],
      status: "error",
      code: 404,
      message: "Quiz not in collection",
    };
  }

  return results;
}

export async function addQuizzesToCollectionBulk(
  collectionId: string,
  quizIds: string[],
): Promise<{ results: BulkOperationResult[]; summary: BulkAddResult }> {
  validateBulkOperation(quizIds);

  const payload: BulkAddBookmarksDto = { quizIds };
  const response = await addBookmarksBulk(collectionId, payload);

  const results = buildBulkAddResults(quizIds, {
    addedCount: response.data?.addedCount ?? 0,
  });

  return {
    results,
    summary: {
      addedCount: response.data?.addedCount ?? 0,
      totalRequested: quizIds.length,
    },
  };
}

export async function removeQuizzesFromCollectionBulk(
  collectionId: string,
  quizIds: string[],
): Promise<{ results: BulkOperationResult[]; summary: BulkRemoveResult }> {
  validateBulkOperation(quizIds);

  const payload: BulkRemoveBookmarksDto = { quizIds };
  const response = await removeBookmarksBulk(collectionId, payload);

  const results = buildBulkRemoveResults(quizIds, {
    removedCount: response.data?.removedCount ?? 0,
  });

  return {
    results,
    summary: {
      removedCount: response.data?.removedCount ?? 0,
      totalRequested: quizIds.length,
    },
  };
}
