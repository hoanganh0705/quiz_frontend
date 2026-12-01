import { ApiError, getTags } from "@/lib/api";
import { isValidSlug } from "@/lib/forms/regex";

import type { TagQuizzesResponse } from "@/features/tags/types";
import type { TagControllerGetTagBySlug200 } from "@/lib/api/generated/schemas";

export type {
  TagControllerListTagsResult,
  TagControllerGetTagBySlugResult,
  TagControllerGetPopularTagsResult,
  TagControllerGetTrendingTagsResult,
  TagControllerGetTagQuizzesResult,
  TagControllerGetRelatedTagsResult,
  TagControllerGetTagAnalyticsResult,
  TagControllerFollowTagResult,
  TagControllerUnfollowTagResult,
  UserTagControllerListFollowedTagsResult,
} from "@/lib/api/generated/tags/tags";

function createTagNotFoundError(slug: string): ApiError {
  return ApiError.fromInput({
    status: 404,
    code: "TAG_NOT_FOUND",
    title: "NotFound",
    message: `Tag "${slug}" not found.`,
    instance: `/api/v1/tags/${encodeURIComponent(slug)}`,
  });
}

export interface ListTagsParams {
  cursor?: string;
  limit?: number;
  signal?: AbortSignal;
}

export async function listTags(params?: ListTagsParams) {
  const sdk = getTags();
  const forwarded: Parameters<typeof sdk.tagControllerListTags>[0] = {};
  if (params?.cursor !== undefined) forwarded.cursor = params.cursor;
  if (params?.limit !== undefined) forwarded.limit = params.limit;
  return sdk.tagControllerListTags(forwarded);
}

export async function getTagBySlug(
  slug: string,
): Promise<TagControllerGetTagBySlug200> {
  const sdk = getTags();
  const normalized = slug.trim().toLowerCase();

  if (!isValidSlug(normalized)) {
    throw createTagNotFoundError(slug);
  }

  return sdk.tagControllerGetTagBySlug(normalized);
}

export const getTag = getTagBySlug;

export async function getTagsPopular(params?: { limit?: number }) {
  const sdk = getTags();
  return sdk.tagControllerGetPopularTags(params);
}

export async function getTagsTrending(params?: { limit?: number }) {
  const sdk = getTags();
  return sdk.tagControllerGetTrendingTags(params);
}

export async function getTagQuizzes(
  slug: string,
  params?: { cursor?: string; limit?: number },
): Promise<TagQuizzesResponse> {
  const sdk = getTags();
  return sdk.tagControllerGetTagQuizzes(slug, params);
}

export async function getRelatedTags(
  slug: string,
  params?: { limit?: number },
) {
  const sdk = getTags();
  return sdk.tagControllerGetRelatedTags(slug, params);
}

export async function getTagAnalytics(id: string) {
  const sdk = getTags();
  return sdk.tagControllerGetTagAnalytics(id);
}

export async function followedTags(params?: {
  cursor?: string;
  limit?: number;
}) {
  const sdk = getTags();
  return sdk.userTagControllerListFollowedTags(params);
}

export async function followTag(id: string): Promise<void> {
  const sdk = getTags();
  await sdk.tagControllerFollowTag(id);
}

export async function unfollowTag(id: string): Promise<void> {
  const sdk = getTags();
  await sdk.tagControllerUnfollowTag(id);
}
