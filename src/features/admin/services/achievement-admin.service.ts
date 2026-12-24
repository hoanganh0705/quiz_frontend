import {
  reevaluateUserBadges,
  revokeUserBadge as revokeUserBadgeApi,
} from "@/lib/api/generated/hooks/achievements/achievements";

import type { ReevaluateUserResponseDto } from "@/lib/api/generated/schemas";

export type AchievementReevaluateResponseDto = ReevaluateUserResponseDto;

export interface AchievementBadgeRevokeResponseDto {
  userId: string;
  badgeId: string;
  revokedAt: string;
}

export async function reevaluateUserAchievements(
  userId: string,
): Promise<AchievementReevaluateResponseDto> {
  // REVAL_RUNNING
  const wrapped = await reevaluateUserBadges(userId);
  return (
    (wrapped.data.data as AchievementReevaluateResponseDto) ??
    (wrapped.data as unknown as AchievementReevaluateResponseDto)
  );
}

export async function revokeUserBadge(
  userId: string,
  badgeId: string,
): Promise<AchievementBadgeRevokeResponseDto> {
  // BADGE_NOT_GRANTED
  await revokeUserBadgeApi(userId, badgeId);
  return {
    userId,
    badgeId,
    revokedAt: new Date().toISOString(),
  };
}
