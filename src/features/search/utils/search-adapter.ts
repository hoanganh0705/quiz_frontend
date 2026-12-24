import type {
  SearchErrorCode,
  SearchGroup,
  SearchResponseDto,
  SearchResultKind,
} from "@/features/search/types/search.types";
import type { ApiError } from "@/lib/api";
import type { SearchResponseDto as SearchResponseWireDto } from "@/lib/api/generated/schemas/searchResponseDto";

export const SEARCH_MIN_QUERY_LENGTH = 2;

function buildHrefForKind(
  kind: SearchResultKind,
  item: { id: string; slug?: string | null },
): string {
  switch (kind) {
    case "quiz":
      return `/quizzes/${item.slug ?? item.id}`;
    case "user":
    case "social":
      return `/profile/${item.id}`;
    case "achievement":
      return `/achievements#${item.id}`;
    case "ranking":
      return `/leaderboard#${item.id}`;
    case "category":
      return `/categories/${item.id}`;
    case "comment":
      return `/quizzes/${item.id}#comments`;
    default:
      return "/";
  }
}

export function adaptWireToFeature(
  wire: SearchResponseWireDto,
): SearchResponseDto {
  const groups: Partial<Record<SearchResultKind, SearchGroup<unknown>>> = {};
  const addGroup = <T>(kind: SearchResultKind, items: T[]) => {
    if (items.length > 0) {
      groups[kind] = { kind, items, visibility: "public" };
    }
  };

  addGroup(
    "quiz",
    (wire.quizzes ?? []).map((q) => ({
      id: q.quizId,
      quizId: q.quizId,
      title: q.title,
      slug: q.slug,
      displayName: q.title,
      subtitle: undefined,
      href: buildHrefForKind("quiz", { id: q.quizId, slug: q.slug }),
      visibility: "public" as const,
    })),
  );

  addGroup(
    "user",
    (wire.users ?? []).map((u) => {
      const displayName = u.displayName ?? u.username;
      return {
        id: u.userId,
        userId: u.userId,
        username: u.username,
        displayName,
        subtitle: u.username !== displayName ? u.username : undefined,
        href: buildHrefForKind("user", { id: u.userId }),
        visibility: "public" as const,
      };
    }),
  );

  addGroup(
    "category",
    (wire.categories ?? []).map((c) => ({
      id: c.categoryId,
      categoryId: c.categoryId,
      name: c.name,
      displayName: c.name,
      subtitle: undefined,
      href: buildHrefForKind("category", { id: c.categoryId }),
      visibility: "public" as const,
    })),
  );

  addGroup(
    "comment",
    (wire.comments ?? []).map((c) => ({
      id: c.commentId,
      commentId: c.commentId,
      quizId: c.quizId,
      displayName: "Comment",
      subtitle: undefined,
      href: buildHrefForKind("comment", { id: c.quizId }),
      visibility: "public" as const,
    })),
  );

  return { query: wire.query, groups };
}

export function mapApiErrorToSearchCode(
  apiErr: ApiError,
  trimmedQueryLength: number,
): SearchErrorCode {
  const { code, status } = apiErr;

  if (code === "GLOBAL_RATE_LIMITED" || status === 429) {
    return "SEARCH_RATE_LIMITED";
  }
  if (code === "GLOBAL_UNAUTHENTICATED" || status === 401) {
    return "UNAUTHORIZED";
  }
  if (code === "GLOBAL_FORBIDDEN" || status === 403) {
    return "FORBIDDEN";
  }
  if (status === 400 || code === "GLOBAL_VALIDATION_FAILED") {
    return trimmedQueryLength < SEARCH_MIN_QUERY_LENGTH
      ? "SEARCH_QUERY_TOO_SHORT"
      : "SEARCH_INVALID_QUERY";
  }
  if (status >= 500 || code === "GLOBAL_INTERNAL_ERROR") {
    return status === 503
      ? "SEARCH_BACKEND_UNAVAILABLE"
      : "GLOBAL_INTERNAL_ERROR";
  }
  return "GLOBAL_INTERNAL_ERROR";
}
