"use client";

import { memo } from "react";

import { Award } from "lucide-react";

import {
  getBadgeIconComponent,
  TIER_CONFIG,
} from "@/features/achievements/components/shared/AchievementShared";
import { useMyBadges } from "@/features/achievements/hooks";

import { Skeleton } from "@/components/ui/Skeleton";

import { formatShortDate } from "@/shared/utils/date-utils";

const SKELETON_COUNT = 12;

function BadgeSkeletonItem() {
  return (
    <div className="flex flex-col items-center gap-2 p-4 rounded-xl border bg-card">
      <Skeleton className="w-12 h-12 rounded-full" />
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-3 w-16" />
    </div>
  );
}

function BadgeGallerySkeleton() {
  return (
    <div
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
      aria-busy="true"
      aria-label="Loading badges"
    >
      {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
        <BadgeSkeletonItem key={i} />
      ))}
    </div>
  );
}

function BadgeEmptyState() {
  return (
    <div
      className="flex flex-col items-center justify-center py-12 text-center"
      role="status"
    >
      <Award
        className="w-12 h-12 text-muted-foreground mb-4"
        aria-hidden="true"
      />
      <p className="text-sm text-muted-foreground max-w-xs">
        No badges earned yet.
      </p>
    </div>
  );
}

export const BadgeGallery = memo(function BadgeGallery() {
  const { badges, isLoading, error } = useMyBadges();

  if (isLoading) {
    return <BadgeGallerySkeleton />;
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-destructive">
          Failed to load badges. Please try again.
        </p>
      </div>
    );
  }

  if (badges.length === 0) {
    return <BadgeEmptyState />;
  }

  return (
    <div
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
      role="list"
      aria-label={`${badges.length} badges earned`}
    >
      {badges.map((badge) => {
        const tierCfg = TIER_CONFIG[badge.tier] ?? TIER_CONFIG.BRONZE;
        const Icon = getBadgeIconComponent(
          badge.name,
          badge.description,
          badge.code,
        );
        const earnedDate = formatShortDate(badge.earnedAt);

        return (
          <div
            key={badge.id}
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border ${tierCfg.badgeBorder} bg-card hover:bg-muted/50 transition-colors ${tierCfg.badgeBg}`}
            role="listitem"
            title={`${badge.name} - Earned ${earnedDate}`}
          >
            <div className={`p-3 rounded-full ${tierCfg.iconBg}`}>
              <Icon className="w-7 h-7" aria-hidden="true" />
            </div>

            <span
              className={`text-sm font-medium text-center ${tierCfg.textColor}`}
            >
              {badge.name}
            </span>

            {badge.description ? (
              <span className="text-xs text-muted-foreground text-center line-clamp-2">
                {badge.description}
              </span>
            ) : null}

            <span className="text-xs text-muted-foreground">
              Earned {earnedDate}
            </span>

            <span
              className={`text-xs px-2 py-0.5 rounded-full ${tierCfg.badgeBg} ${tierCfg.textColor}`}
            >
              {tierCfg.label}
            </span>
          </div>
        );
      })}
    </div>
  );
});
