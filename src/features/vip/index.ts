export { VipAvatarRing } from "./components/VipAvatarRing";
export { VipBadge } from "./components/VipBadge";
export { VipPage } from "./components/VipPage";
export { VipUpgradeDialog } from "./components/VipUpgradeDialog";

export { useVipStatus } from "./hooks/useVipStatus";
export { VIP_QUERY_KEYS, getMyVipStatus } from "./services/vip.service";

export type {
  PlanTier,
  VipEntitlementStatus,
  VipGrant,
  VipLimits,
  VipStatus,
  VipUpgradeTrigger,
} from "./types/vip.types";
