import type {
  AchievementHistoryFilters,
  BadgeCatalogFilters,
} from "@/features/achievements/types/achievement.types";

const DEFAULT_CATALOG_FILTERS: BadgeCatalogFilters = {
  tier: undefined,
  category: undefined,
};

const DEFAULT_HISTORY_FILTERS: AchievementHistoryFilters = {
  page: 1,
  limit: undefined,
  category: undefined,
};

export const ACHIEVEMENT_CACHE_KEYS = {
  all: ["achievements"] as const,

  catalogAll() {
    return ["achievements", "catalog"] as const;
  },

  catalog(filters: BadgeCatalogFilters = DEFAULT_CATALOG_FILTERS) {
    return [
      "achievements",
      "catalog",
      filters.tier ?? "all",
      filters.category ?? "all",
    ] as const;
  },

  detail(code: string) {
    return ["achievements", "badge", code] as const;
  },

  myBadges() {
    return ["achievements", "me", "badges"] as const;
  },

  userBadges(userId: string) {
    return ["achievements", "user", userId, "badges"] as const;
  },

  historyAll() {
    return ["achievements", "me", "history"] as const;
  },

  history(filters: AchievementHistoryFilters = DEFAULT_HISTORY_FILTERS) {
    return [
      "achievements",
      "me",
      "history",
      filters.page ?? 1,
      filters.limit ?? -1,
      filters.category ?? "all",
    ] as const;
  },
} as const;

export interface AchievementInvalidationKeys {
  catalog: ReturnType<typeof ACHIEVEMENT_CACHE_KEYS.catalogAll>;
  myBadges: ReturnType<typeof ACHIEVEMENT_CACHE_KEYS.myBadges>;
  history: ReturnType<typeof ACHIEVEMENT_CACHE_KEYS.historyAll>;
  detail: (code: string) => ReturnType<typeof ACHIEVEMENT_CACHE_KEYS.detail>;
}

export function makeAchievementInvalidationKeys(): AchievementInvalidationKeys {
  return {
    catalog: ACHIEVEMENT_CACHE_KEYS.catalogAll(),
    myBadges: ACHIEVEMENT_CACHE_KEYS.myBadges(),
    history: ACHIEVEMENT_CACHE_KEYS.historyAll(),
    detail: (code) => ACHIEVEMENT_CACHE_KEYS.detail(code),
  };
}
