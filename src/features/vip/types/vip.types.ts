export type PlanTier = "free" | "vip";

export type VipEntitlementStatus = "active" | "revoked";

export interface VipLimits {
  readonly maxLiveRoomPlayers: number;
  readonly maxBookmarkCollections: number | null;
  readonly attemptHistoryWindowDays: number | null;
  readonly canPracticeMissedQuestions: boolean;
}

export interface VipGrant {
  readonly entitlementId: string;
  readonly paymentOrderId: string | null;
  readonly durationDays: number;
  readonly startsAt: string;
  readonly expiresAt: string;
  readonly status: VipEntitlementStatus;
  readonly revokedAt: string | null;
  readonly createdAt: string;
}

export interface VipStatus {
  readonly tier: PlanTier;
  readonly isVip: boolean;
  readonly vipExpiresAt: string | null;
  readonly daysRemaining: number;
  readonly limits: VipLimits;
  readonly grants: readonly VipGrant[];
}

export type VipUpgradeTrigger =
  | "large-room"
  | "bookmark-collections"
  | "attempt-history"
  | "practice-missed";
