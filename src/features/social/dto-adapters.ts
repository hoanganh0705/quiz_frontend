import type { socialControllerGetFriendLeaderboard } from "@/lib/api/generated/hooks/social/social";
import type {
  FriendLeaderboardDto,
  FriendLeaderboardEntryDto,
} from "./types/analytics";
import type {
  Relationship,
  RelationshipStatusDto,
  SocialBlockedUserDto,
  SocialFriendRequestDto,
  SocialMutualDto,
  SocialUserSummaryDto,
} from "./types/relationship";

type WireRecord = Record<string, unknown>;

const EPOCH_ISO = new Date(0).toISOString();

const asRecord = (input: unknown): WireRecord =>
  input && typeof input === "object" ? (input as WireRecord) : {};

const readStr = (val: unknown, fallback = ""): string =>
  typeof val === "string" ? val : fallback;

const readOptStr = (val: unknown): string | null =>
  typeof val === "string" ? val : null;

const readNum = (val: unknown, fallback = 0): number =>
  typeof val === "number" ? val : fallback;

const firstStr = (...vals: unknown[]): string => {
  for (const val of vals) {
    if (typeof val === "string") return val;
  }
  return "";
};

function toRelationship(wire: WireRecord): Relationship {
  if (wire.isFriend === true) return "friend";
  if (wire.isBlocked === true) return "blocked";
  if (wire.isBlockedBy === true) return "blocked_by";
  if (wire.hasPendingRequest === true) return "incoming_request";
  return "none";
}

function toUserSummary(input: unknown): SocialUserSummaryDto {
  const wire = asRecord(input);
  const userId = firstStr(wire.userId, wire.requesterId);

  return Object.freeze({
    id: userId,
    userId,
    userName: firstStr(wire.userName, wire.username),
    displayName: readOptStr(wire.displayName),
    avatarUrl: readOptStr(wire.avatarUrl),
    isPrivate: wire.isPrivate === true,
    createdAt: readStr(wire.createdAt, EPOCH_ISO),
  });
}

export function stripRelationshipInternalIds(
  input: unknown,
): RelationshipStatusDto {
  const wire = asRecord(input);

  return Object.freeze({
    userId: readStr(wire.userId),
    relationship: toRelationship(wire),
    since: readStr(wire.since, EPOCH_ISO),
    friendshipId: undefined as never,
  });
}

export function toSocialUserSummaryFromFriendRow(
  input: unknown,
): SocialUserSummaryDto {
  return toUserSummary(input);
}

export function toFriendRequest(
  input: unknown,
  options?: { readonly direction?: "incoming" | "outgoing" },
): SocialFriendRequestDto {
  const wire = asRecord(input);
  const addresseeId = readStr(wire.addresseeId);
  const requester = toUserSummary({
    userId: wire.requesterId,
    userName: wire.requesterUsername,
    displayName: wire.requesterDisplayName,
    avatarUrl: wire.requesterAvatarUrl,
  });

  const addresseeObj =
    wire.addressee && typeof wire.addressee === "object"
      ? (wire.addressee as WireRecord)
      : undefined;
  const hasAddresseeMeta =
    typeof wire.addresseeUsername === "string" ||
    wire.addresseeDisplayName !== undefined ||
    wire.addresseeAvatarUrl !== undefined ||
    addresseeObj !== undefined;

  const addressee = hasAddresseeMeta
    ? toUserSummary({
        userId: addresseeObj?.userId ?? wire.addresseeId,
        userName:
          addresseeObj?.userName ??
          addresseeObj?.username ??
          wire.addresseeUsername,
        displayName: addresseeObj?.displayName ?? wire.addresseeDisplayName,
        avatarUrl: addresseeObj?.avatarUrl ?? wire.addresseeAvatarUrl,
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

  return Object.freeze({
    id: readStr(wire.friendshipId),
    requesterId: readStr(wire.requesterId),
    addresseeId,
    requester,
    ...(addressee !== undefined ? { addressee } : {}),
    createdAt: readStr(wire.createdAt, EPOCH_ISO),
  });
}

export function toBlockedUser(input: unknown): SocialBlockedUserDto {
  const wire = asRecord(input);
  const id = firstStr(wire.blockedId, wire.userId);
  const user = toUserSummary({
    userId: id,
    userName: wire.userName ?? wire.username ?? wire.blockedUsername,
    displayName: wire.displayName ?? wire.blockedDisplayName,
    avatarUrl: wire.avatarUrl ?? wire.blockedAvatarUrl,
  });

  return Object.freeze({
    id,
    userId: id,
    user,
    since: readStr(wire.since ?? wire.createdAt, EPOCH_ISO),
  });
}

export function toMutual(input: unknown): SocialMutualDto {
  const wire = asRecord(input);
  const user = toUserSummary({
    userId: wire.userId,
    userName: wire.username,
    displayName: wire.displayName,
    avatarUrl: wire.avatarUrl,
  });

  return Object.freeze({
    id: user.userId,
    user,
    mutualFriendsCount: readNum(wire.mutualFriends),
  });
}

export function toFriendLeaderboardFromEnvelope(
  envelope: Awaited<ReturnType<typeof socialControllerGetFriendLeaderboard>>,
): FriendLeaderboardDto {
  const wire = asRecord(envelope?.data);
  const period =
    wire.period === "weekly" ||
    wire.period === "monthly" ||
    wire.period === "all_time"
      ? wire.period
      : "weekly";

  const entries: FriendLeaderboardEntryDto[] = Array.isArray(wire.entries)
    ? wire.entries.map((entry) => {
        const row = asRecord(entry);
        return {
          rank: readNum(row.rank),
          userId: readStr(row.userId),
          username: readStr(row.username),
          displayName: readOptStr(row.displayName),
          avatarUrl: readOptStr(row.avatarUrl),
          xp: readNum(row.xp),
          friendSince: readStr(row.friendSince),
        };
      })
    : [];

  const rawRank =
    wire.currentUserRank && typeof wire.currentUserRank === "object"
      ? (wire.currentUserRank as WireRecord)
      : null;
  const currentUserRank =
    rawRank && typeof rawRank.rank === "number" && typeof rawRank.xp === "number"
      ? { rank: rawRank.rank, xp: rawRank.xp }
      : null;

  return {
    period,
    entries,
    currentUserRank,
    totalParticipants: readNum(wire.totalParticipants),
    ...(typeof wire.staleAt === "string" ? { staleAt: wire.staleAt } : {}),
    ...(typeof wire.isStale === "boolean" ? { isStale: wire.isStale } : {}),
  };
}
