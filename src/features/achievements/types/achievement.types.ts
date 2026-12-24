import type {
  AchievementHistoryItemResponseDto,
  BadgeCatalogItemResponseDto,
  BadgeDetailsResponseDto,
  BadgeDetailsResponseDtoEvaluationMode,
  MyBadgeItemDto,
  PublicAchievementProfileResponseDto,
} from "@/lib/api/generated/schemas";
import type { NormalizedBadge } from "@/lib/realtime/dto-adapters";

export type BadgeTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM" | "DIAMOND";

export type BadgeCategory =
  | "PARTICIPATION"
  | "PERFORMANCE"
  | "STREAK"
  | "SOCIAL"
  | "SPECIAL";

export interface BadgeCatalogFilters {
  tier?: BadgeTier;
  category?: BadgeCategory;
}

export interface AchievementHistoryFilters {
  page?: number;
  limit?: number;
  category?: BadgeCategory;
}

export const DEFAULT_BADGE_CATALOG_FILTERS: BadgeCatalogFilters = {
  tier: undefined,
  category: undefined,
};

export const DEFAULT_ACHIEVEMENT_HISTORY_FILTERS: AchievementHistoryFilters = {
  page: undefined,
  limit: undefined,
  category: undefined,
};

export type BadgeSummary = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  tier: BadgeTier;
  totalEarned: number;
};

export type BadgeEarnCondition = {
  ruleType: string;
  metric: string | null;
  threshold: number | null;
  description: string;
};

export type BadgeDetail = BadgeSummary & {
  deprecated: boolean;
  evaluationMode?: BadgeDetailsResponseDtoEvaluationMode;
  earnConditions?: BadgeEarnCondition[];
};

export type BadgeProgress = {
  code: string;
  current: number;
  target: number;
  percent: number;
  isComplete: boolean;
};

export type EarnedBadge = Omit<BadgeSummary, "totalEarned"> & {
  earnedAt: string;
  progress?: BadgeProgress;
};

export type AchievementHistoryEntry = {
  id: string;
  code: string;
  name: string;
  tier: BadgeTier;
  earnedAt: string;
  category?: BadgeCategory;
  source?: "attempt" | "social" | "system";
};

export type UserBadgeProfile = Omit<
  PublicAchievementProfileResponseDto,
  "featuredBadges"
> & {
  featuredBadges: EarnedBadge[];
};

export type AchievementErrorCode =
  | "BADGE_NOT_FOUND"
  | "BADGE_HIDDEN"
  | "BADGE_DEFERRED"
  | "ACHIEVEMENT_FORBIDDEN"
  | "ACHIEVEMENT_RATE_LIMITED"
  | "ACHIEVEMENT_SERVICE_UNAVAILABLE"
  | "UNAUTHORIZED"
  | "GLOBAL_INTERNAL_ERROR";

const RARITY_TO_TIER: Readonly<Record<string, BadgeTier>> = {
  LEGENDARY: "DIAMOND",
  DIAMOND: "DIAMOND",
  EPIC: "PLATINUM",
  PLATINUM: "PLATINUM",
  RARE: "GOLD",
  GOLD: "GOLD",
  UNCOMMON: "SILVER",
  SILVER: "SILVER",
};

const readStr = (val: unknown, fallback = ""): string =>
  typeof val === "string" ? val : fallback;

const readOptStr = (val: unknown): string | null =>
  typeof val === "string" ? val : null;

function rarityToTier(rarity: string | null | undefined): BadgeTier {
  return typeof rarity === "string"
    ? (RARITY_TO_TIER[rarity.toUpperCase()] ?? "BRONZE")
    : "BRONZE";
}

function readBadgeBase(
  record: Record<string, unknown>,
): Omit<BadgeSummary, "totalEarned"> {
  const id = readStr(record.id);
  return {
    id,
    code: readStr(record.code, readStr(record.badgeId, id)),
    name: readStr(record.name),
    description: readOptStr(record.description),
    tier: rarityToTier(readOptStr(record.rarity)),
  };
}

export function toBadgeSummary(
  wire: NormalizedBadge | BadgeCatalogItemResponseDto | null | undefined,
): BadgeSummary {
  if (!wire) {
    return {
      id: "",
      code: "",
      name: "",
      description: null,
      tier: "BRONZE",
      totalEarned: 0,
    };
  }
  const record = wire as Record<string, unknown>;
  return {
    ...readBadgeBase(record),
    totalEarned: typeof record.earnedCount === "number" ? record.earnedCount : 0,
  };
}

export function toBadgeDetail(
  wire: BadgeDetailsResponseDto | null | undefined,
  options: { deprecated?: boolean } = {},
): BadgeDetail | null {
  if (!wire) return null;
  const evaluationMode =
    wire.evaluationMode === "deferred" ||
    wire.evaluationMode === "both" ||
    wire.evaluationMode === "immediate"
      ? wire.evaluationMode
      : undefined;
  const earnConditions = Array.isArray(wire.earnConditions)
    ? wire.earnConditions
        .filter(
          (item) =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof item.description === "string",
        )
        .map((item) => ({
          ruleType: String(item.ruleType ?? ""),
          metric: readOptStr(item.metric),
          threshold: typeof item.threshold === "number" ? item.threshold : null,
          description: item.description,
        }))
    : undefined;

  return {
    id: wire.id,
    code: wire.id,
    name: wire.name,
    description: wire.description,
    tier: rarityToTier(wire.rarity),
    totalEarned: wire.earnedCount,
    deprecated: options.deprecated ?? false,
    ...(evaluationMode ? { evaluationMode } : {}),
    ...(earnConditions ? { earnConditions } : {}),
  };
}

export function toEarnedBadge(
  wire:
    | MyBadgeItemDto
    | NormalizedBadge
    | Record<string, unknown>
    | null
    | undefined,
  progress?: BadgeProgress | null,
): EarnedBadge | null {
  if (!wire) return null;
  const record = wire as Record<string, unknown>;
  return {
    ...readBadgeBase(record),
    earnedAt: readStr(record.earnedAt),
    ...(progress ? { progress } : {}),
  };
}

export function toUserBadgeProfile(
  wire: PublicAchievementProfileResponseDto | null | undefined,
): UserBadgeProfile | null {
  if (!wire) return null;
  const featuredBadges = (wire.featuredBadges ?? []).flatMap((entry) => {
    const earned = toEarnedBadge({
      badgeId: entry.badgeId,
      name: entry.badgeName,
      rarity: entry.rarity,
      earnedAt: "",
    });
    return earned ? [earned] : [];
  });
  return {
    userId: wire.userId,
    totalBadges: wire.totalBadges,
    rareBadges: wire.rareBadges,
    highestRank: wire.highestRank,
    featuredBadges,
  };
}

export function toAchievementHistoryEntry(
  wire: AchievementHistoryItemResponseDto,
): AchievementHistoryEntry {
  return {
    id: wire.badgeId,
    code: wire.badgeId,
    name: wire.badgeName,
    tier: "BRONZE",
    earnedAt: wire.earnedAt,
  };
}

export {
  ACHIEVEMENT_CACHE_KEYS,
  makeAchievementInvalidationKeys,
} from "@/features/achievements/query-keys";
export type { AchievementInvalidationKeys } from "@/features/achievements/query-keys";
