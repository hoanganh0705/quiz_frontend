import { RELATIONSHIP_VALUES } from "./types/relationship";

import type {
  FriendLeaderboardDto,
  FriendLeaderboardEntryDto,
} from "./types/analytics";
import type {
  Relationship,
  RelationshipStatusDto,
  SocialBlockedUserDto,
  SocialCountsDto,
  SocialFriendRequestDto,
  SocialMutualDto,
  SocialPage,
  SocialUserSummaryDto,
} from "./types/relationship";
import type { SocialControllerGetFriendLeaderboardResult } from "@/lib/api/generated/social/social";

interface RelationshipStatusWireDto {
  readonly userId?: string;
  readonly since?: string;
  readonly isFriend?: boolean;
  readonly hasPendingRequest?: boolean;
  readonly isBlocked?: boolean;
  readonly isBlockedBy?: boolean;
  readonly friendshipId?: unknown;
}

export function stripRelationshipInternalIds(
  input: unknown,
): RelationshipStatusDto {
  const wire = (input ?? {}) as RelationshipStatusWireDto;
  const userId = typeof wire.userId === "string" ? wire.userId : "";
  const relationship = toRelationship(wire);
  const since =
    typeof wire.since === "string" ? wire.since : new Date(0).toISOString();

  void wire.friendshipId;
  return Object.freeze({
    userId,
    relationship,
    since,
    friendshipId: undefined as never,
  });
}

function isKnownRelationship(value: string): value is Relationship {
  return (RELATIONSHIP_VALUES as readonly string[]).includes(value);
}

export function toRelationship(input: unknown): Relationship {
  if (typeof input === "string") {
    if (isKnownRelationship(input)) return input;
    return "none";
  }

  if (input && typeof input === "object") {
    const wire = input as Partial<RelationshipStatusWireDto>;
    if (wire.isFriend === true) return "friend";
    if (wire.isBlocked === true) return "blocked";
    if (wire.isBlockedBy === true) return "blocked_by";
    if (wire.hasPendingRequest === true) return "incoming_request";
    return "none";
  }

  return "none";
}

const EMPTY_OFFSET_PAGE = Object.freeze({
  items: [] as readonly unknown[],
  paginationKind: "offset" as const,
  total: 0,
  offset: 0,
  limit: 0,
});

export function normalizeSocialOffsetPage<T>(
  input:
    | {
        data: readonly T[];
        meta: {
          pagination: {
            kind: "offset";
            total: number;
            offset: number;
            limit: number;
          };
        };
      }
    | null
    | undefined,
): SocialPage<T> {
  if (input === null || input === undefined) {
    return EMPTY_OFFSET_PAGE as SocialPage<T>;
  }
  const out = {
    items: input.data,
    paginationKind: "offset" as const,
    total: input.meta.pagination.total,
    offset: input.meta.pagination.offset,
    limit: input.meta.pagination.limit,
  };
  return Object.freeze(out);
}

export function normalizeSocialCursorPage<T>(
  input:
    | {
        data: readonly T[];
        meta: {
          pagination: {
            kind: "cursor";
            nextCursor: string | null;
            limit: number;
          };
        };
      }
    | null
    | undefined,
): SocialPage<T> {
  if (input === null || input === undefined) {
    return EMPTY_OFFSET_PAGE as SocialPage<T>;
  }
  const out = {
    items: input.data,
    paginationKind: "cursor" as const,
    nextCursor: input.meta.pagination.nextCursor,
    limit: input.meta.pagination.limit,
  };
  return Object.freeze(out);
}

export function normalizeSocialPage<T>(input: unknown): SocialPage<T> {
  if (input === null || input === undefined) {
    return EMPTY_OFFSET_PAGE as SocialPage<T>;
  }
  if (typeof input !== "object") {
    return EMPTY_OFFSET_PAGE as SocialPage<T>;
  }
  const envelope = input as {
    data?: unknown;
    meta?: { pagination?: { kind?: string } };
  };
  const data = Array.isArray(envelope.data)
    ? (envelope.data as readonly T[])
    : [];
  const kind = envelope.meta?.pagination?.kind;
  if (kind === "cursor") {
    const cursor = (
      envelope.meta?.pagination as { nextCursor?: unknown } | undefined
    )?.nextCursor;
    return normalizeSocialCursorPage<T>({
      data,
      meta: {
        pagination: {
          kind: "cursor",
          nextCursor: typeof cursor === "string" ? cursor : null,
          limit: data.length,
        },
      },
    });
  }

  const total = (envelope.meta?.pagination as { total?: unknown } | undefined)
    ?.total;
  const offset = (envelope.meta?.pagination as { offset?: unknown } | undefined)
    ?.offset;
  const limit = (envelope.meta?.pagination as { limit?: unknown } | undefined)
    ?.limit;
  return normalizeSocialOffsetPage<T>({
    data,
    meta: {
      pagination: {
        kind: "offset",
        total: typeof total === "number" ? total : data.length,
        offset: typeof offset === "number" ? offset : 0,
        limit: typeof limit === "number" ? limit : data.length,
      },
    },
  });
}

function extractNullableString(input: unknown): string | null {
  if (input === null || input === undefined) return null;
  if (typeof input === "string") return input;
  return null;
}

interface UserRowWireDto {
  readonly userId?: string;
  readonly requesterId?: string;
  readonly username?: string;
  readonly userName?: string;
  readonly displayName?: unknown;
  readonly avatarUrl?: unknown;
  readonly createdAt?: string;
  readonly isPrivate?: boolean;
}

export function toUserSummary(input: unknown): SocialUserSummaryDto {
  const wire = (input ?? {}) as UserRowWireDto;
  const userId =
    typeof wire.userId === "string"
      ? wire.userId
      : typeof wire.requesterId === "string"
        ? wire.requesterId
        : "";
  const userName =
    typeof wire.userName === "string"
      ? wire.userName
      : typeof wire.username === "string"
        ? wire.username
        : "";
  const displayName = extractNullableString(wire.displayName);
  const avatarUrl = extractNullableString(wire.avatarUrl);
  const createdAt =
    typeof wire.createdAt === "string"
      ? wire.createdAt
      : new Date(0).toISOString();

  return Object.freeze({
    id: userId,
    userId,
    userName,
    displayName,
    avatarUrl,
    isPrivate: wire.isPrivate === true,
    createdAt,
  });
}

export function toSocialUserSummaryFromFriendRow(
  input: unknown,
): SocialUserSummaryDto {
  const wire = (input ?? {}) as UserRowWireDto & {
    readonly friendshipId?: unknown;
    readonly friendSince?: unknown;
  };

  void wire.friendshipId;
  void wire.friendSince;
  return toUserSummary(input);
}

export function toFriendRequest(
  input: unknown,
  options?: { readonly direction?: "incoming" | "outgoing" },
): SocialFriendRequestDto {
  const wire = (input ?? {}) as {
    readonly friendshipId?: string;
    readonly requesterId?: string;
    readonly addresseeId?: string;
    readonly requesterUsername?: string;
    readonly createdAt?: string;
    readonly requesterDisplayName?: unknown;
    readonly requesterAvatarUrl?: unknown;
    readonly addresseeUsername?: string;
    readonly addresseeDisplayName?: unknown;
    readonly addresseeAvatarUrl?: unknown;
    readonly addressee?: UserRowWireDto;
  };
  const friendshipId = wire.friendshipId ?? "";
  const requesterId = wire.requesterId ?? "";
  const addresseeId = wire.addresseeId ?? "";
  const requester = toUserSummary({
    userId: wire.requesterId,
    userName: wire.requesterUsername,
    displayName: wire.requesterDisplayName,
    avatarUrl: wire.requesterAvatarUrl,
  });
  const hasAddresseeMeta =
    typeof wire.addresseeUsername === "string" ||
    wire.addresseeDisplayName !== undefined ||
    wire.addresseeAvatarUrl !== undefined ||
    (wire.addressee !== undefined && wire.addressee !== null);
  const addressee = hasAddresseeMeta
    ? toUserSummary({
        userId: wire.addressee?.userId ?? wire.addresseeId,
        userName:
          wire.addressee?.userName ??
          wire.addressee?.username ??
          wire.addresseeUsername,
        displayName:
          wire.addressee?.displayName ?? wire.addresseeDisplayName,
        avatarUrl: wire.addressee?.avatarUrl ?? wire.addresseeAvatarUrl,
      })
    : options?.direction === "outgoing" &&
        (typeof wire.requesterUsername === "string" ||
          wire.requesterDisplayName !== undefined ||
          wire.requesterAvatarUrl !== undefined)
      ? toUserSummary({
          userId: addresseeId,
          userName: wire.requesterUsername,
          displayName: wire.requesterDisplayName,
          avatarUrl: wire.requesterAvatarUrl,
        })
      : addresseeId
        ? toUserSummary({ userId: addresseeId })
        : undefined;
  const createdAt =
    typeof wire.createdAt === "string"
      ? wire.createdAt
      : new Date(0).toISOString();

  return Object.freeze({
    id: friendshipId,
    requesterId,
    addresseeId,
    requester,
    ...(addressee !== undefined ? { addressee } : {}),
    createdAt,
  });
}

export function toBlockedUser(input: unknown): SocialBlockedUserDto {
  const wire = (input ?? {}) as {
    readonly blockedId?: string;
    readonly userId?: string;
    readonly username?: string;
    readonly userName?: string;
    readonly blockedUsername?: string;
    readonly displayName?: unknown;
    readonly blockedDisplayName?: unknown;
    readonly avatarUrl?: unknown;
    readonly blockedAvatarUrl?: unknown;
    readonly createdAt?: string;
    readonly since?: string;
  };
  const id = wire.blockedId ?? wire.userId ?? "";
  const user = toUserSummary({
    userId: id,
    userName: wire.userName ?? wire.username ?? wire.blockedUsername,
    displayName: wire.displayName ?? wire.blockedDisplayName,
    avatarUrl: wire.avatarUrl ?? wire.blockedAvatarUrl,
  });
  const since = wire.since ?? wire.createdAt ?? new Date(0).toISOString();
  return Object.freeze({
    id,
    userId: id,
    user,
    since,
  });
}

export function toSocialCounts(input: unknown): SocialCountsDto {
  const wire = (input ?? {}) as {
    readonly friends?: number;
    readonly friendCount?: number;
    readonly blocked?: number;
    readonly pendingIncomingCount?: number;
    readonly pendingOutgoingCount?: number;
  };

  const friends = wire.friends ?? wire.friendCount ?? 0;
  const blocked = wire.blocked ?? 0;
  const hasPendingIncoming = typeof wire.pendingIncomingCount === "number";
  const hasPendingOutgoing = typeof wire.pendingOutgoingCount === "number";

  return Object.freeze({
    friends,
    blocked,
    pendingIncomingCount: hasPendingIncoming
      ? wire.pendingIncomingCount
      : undefined,
    pendingOutgoingCount: hasPendingOutgoing
      ? wire.pendingOutgoingCount
      : undefined,
  });
}

interface MutualItemWireDto {
  readonly userId?: string;
  readonly username?: string;
  readonly displayName?: unknown;
  readonly avatarUrl?: unknown;
  readonly mutualFriends?: number;
}

export function toMutual(input: unknown): SocialMutualDto {
  const wire = (input ?? {}) as MutualItemWireDto;
  const user = toUserSummary({
    userId: wire.userId,
    userName: wire.username,
    displayName: wire.displayName,
    avatarUrl: wire.avatarUrl,
  });
  const mutualFriendsCount =
    typeof wire.mutualFriends === "number" ? wire.mutualFriends : 0;
  return Object.freeze({
    id: user.userId,
    user,
    mutualFriendsCount,
  });
}

export function toFriendLeaderboardEntry(
  input: unknown,
): FriendLeaderboardEntryDto {
  const wire = (input ?? {}) as {
    rank?: unknown;
    userId?: unknown;
    username?: unknown;
    displayName?: unknown;
    avatarUrl?: unknown;
    xp?: unknown;
    friendSince?: unknown;
  };
  return {
    rank: typeof wire.rank === "number" ? wire.rank : 0,
    userId: typeof wire.userId === "string" ? wire.userId : "",
    username: typeof wire.username === "string" ? wire.username : "",
    displayName: typeof wire.displayName === "string" ? wire.displayName : null,
    avatarUrl: typeof wire.avatarUrl === "string" ? wire.avatarUrl : null,
    xp: typeof wire.xp === "number" ? wire.xp : 0,
    friendSince: typeof wire.friendSince === "string" ? wire.friendSince : "",
  };
}

export function toFriendLeaderboard(input: unknown): FriendLeaderboardDto {
  const wire = (input ?? {}) as {
    period?: unknown;
    entries?: unknown;
    currentUserRank?: unknown;
    totalParticipants?: unknown;
    staleAt?: unknown;
    isStale?: unknown;
  };
  const period =
    wire.period === "weekly" ||
    wire.period === "monthly" ||
    wire.period === "all_time"
      ? wire.period
      : "weekly";
  const entries = Array.isArray(wire.entries)
    ? wire.entries.map((e) => toFriendLeaderboardEntry(e))
    : [];
  const rawRank = wire.currentUserRank as
    | { rank?: unknown; xp?: unknown }
    | null
    | undefined;
  const currentUserRank =
    rawRank !== null &&
    rawRank !== undefined &&
    typeof rawRank === "object" &&
    typeof rawRank.rank === "number" &&
    typeof rawRank.xp === "number"
      ? { rank: rawRank.rank, xp: rawRank.xp }
      : null;
  return {
    period,
    entries,
    currentUserRank,
    totalParticipants:
      typeof wire.totalParticipants === "number" ? wire.totalParticipants : 0,
    ...(typeof wire.staleAt === "string" ? { staleAt: wire.staleAt } : {}),
    ...(typeof wire.isStale === "boolean" ? { isStale: wire.isStale } : {}),
  };
}

export function toFriendLeaderboardFromEnvelope(
  envelope: SocialControllerGetFriendLeaderboardResult,
): FriendLeaderboardDto {
  return toFriendLeaderboard(envelope?.data);
}
