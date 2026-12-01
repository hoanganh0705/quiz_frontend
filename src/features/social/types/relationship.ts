import type { ErrorCode } from "@/lib/api/error-codes";

export type Relationship =
  | "self"
  | "friend"
  | "incoming_request"
  | "outgoing_request"
  | "blocked"
  | "blocked_by"
  | "none";

export const RELATIONSHIP_VALUES = [
  "self",
  "friend",
  "incoming_request",
  "outgoing_request",
  "blocked",
  "blocked_by",
  "none",
] as const satisfies readonly Relationship[];

export type SocialErrorCode =
  | "SOCIAL_FRIEND_REQUEST_NOT_FOUND"
  | "SOCIAL_FRIEND_REQUEST_FORBIDDEN"
  | "SOCIAL_FRIEND_LIST_FORBIDDEN"
  | "SOCIAL_SELF_FRIEND_REQUEST"
  | "SOCIAL_ALREADY_FRIENDS"
  | "SOCIAL_BLOCKED_USER"
  | "SOCIAL_USER_BLOCKED"
  | "SOCIAL_PENDING_REQUEST_EXISTS"
  | "SOCIAL_FRIENDSHIP_NOT_FOUND"
  | "SOCIAL_USER_NOT_BLOCKED"
  | "GLOBAL_BAD_REQUEST"
  | "GLOBAL_VALIDATION_FAILED"
  | "GLOBAL_UNAUTHENTICATED"
  | "GLOBAL_FORBIDDEN"
  | "GLOBAL_NOT_FOUND"
  | "GLOBAL_CONFLICT"
  | "GLOBAL_RATE_LIMITED"
  | "GLOBAL_INTERNAL_ERROR";

export const SOCIAL_ERROR_CODES = [
  "SOCIAL_FRIEND_REQUEST_NOT_FOUND",
  "SOCIAL_FRIEND_REQUEST_FORBIDDEN",
  "SOCIAL_FRIEND_LIST_FORBIDDEN",
  "SOCIAL_SELF_FRIEND_REQUEST",
  "SOCIAL_ALREADY_FRIENDS",
  "SOCIAL_BLOCKED_USER",
  "SOCIAL_USER_BLOCKED",
  "SOCIAL_PENDING_REQUEST_EXISTS",
  "SOCIAL_FRIENDSHIP_NOT_FOUND",
  "SOCIAL_USER_NOT_BLOCKED",
  "GLOBAL_BAD_REQUEST",
  "GLOBAL_VALIDATION_FAILED",
  "GLOBAL_UNAUTHENTICATED",
  "GLOBAL_FORBIDDEN",
  "GLOBAL_NOT_FOUND",
  "GLOBAL_CONFLICT",
  "GLOBAL_RATE_LIMITED",
  "GLOBAL_INTERNAL_ERROR",
] as const satisfies readonly SocialErrorCode[];

export function isSocialErrorCode(
  code: string | undefined,
): code is SocialErrorCode {
  if (!code) return false;
  return (SOCIAL_ERROR_CODES as readonly string[]).includes(code);
}

export function asErrorCode(code: SocialErrorCode | undefined): ErrorCode {
  return (code ?? "GLOBAL_INTERNAL_ERROR") as ErrorCode;
}

export interface RelationshipStatusDto {
  readonly userId: string;
  readonly relationship: Relationship;
  readonly since: string;
  readonly friendshipId: never;
}

export interface SocialUserSummaryDto {
  readonly id: string;
  readonly userId: string;
  readonly userName: string;
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
  readonly isPrivate: boolean;
  readonly createdAt: string;
}

export interface SocialCountsDto {
  readonly friends: number;
  readonly blocked: number;
  readonly pendingIncomingCount?: number;
  readonly pendingOutgoingCount?: number;
}

export interface SocialBlockedUserDto {
  readonly id: string;
  readonly userId: string;
  readonly user: SocialUserSummaryDto;
  readonly since: string;
}

export interface SocialMutualDto {
  readonly id: string;
  readonly user: SocialUserSummaryDto;
  readonly mutualFriendsCount: number;
}

export interface SocialFriendRequestDto {
  readonly id: string;
  readonly requesterId: string;
  readonly addresseeId: string;
  readonly requester: SocialUserSummaryDto;
  readonly addressee?: SocialUserSummaryDto;
  readonly createdAt: string;
}

export interface RespondFriendRequestDto {
  readonly action: "accept" | "decline";
}

export type BlockUserDto = Record<string, never>;

export type SocialPaginationKind = "offset" | "cursor";

export interface SocialPaginationParams {
  readonly limit?: number;
  readonly cursor?: string;
  readonly offset?: number;
}

export type SocialPage<T> =
  | {
      readonly items: readonly T[];
      readonly paginationKind: "offset";
      readonly total: number;
      readonly offset: number;
      readonly limit: number;
    }
  | {
      readonly items: readonly T[];
      readonly paginationKind: "cursor";
      readonly nextCursor: string | null;
      readonly limit: number;
    };

export const SOCIAL_CACHE_KEYS = {
  makeRelationshipKey(targetUserId: string) {
    return ["social", "v1", "relationship", targetUserId] as const;
  },

  makeFriendsKey(userId: string) {
    return ["social", "v1", "friends", userId] as const;
  },

  makeBlockedKey() {
    return ["social", "v1", "blocked"] as const;
  },

  makeIncomingRequestsKey() {
    return ["social", "v1", "requests", "incoming"] as const;
  },

  makeOutgoingRequestsKey() {
    return ["social", "v1", "requests", "outgoing"] as const;
  },

  makeSearchSuggestionsKey() {
    return ["social", "v1", "search-suggestions"] as const;
  },

  makeUserSearchKey(query: string, pageKey: string) {
    return ["social", "v1", "user-search", query, pageKey] as const;
  },

  makeMutualFriendsKey(targetUserId: string) {
    return ["social", "v1", "mutual-friends", targetUserId] as const;
  },

  makeSocialCountsKey(userId: string) {
    return ["social", "v1", "counts", userId] as const;
  },

  makeFriendLeaderboardKey(
    period: "daily" | "weekly" | "monthly" | "all_time",
  ) {
    return ["social", "v1", "friend-leaderboard", period] as const;
  },
} as const;

export type SocialCacheKeyFactory = keyof typeof SOCIAL_CACHE_KEYS;
