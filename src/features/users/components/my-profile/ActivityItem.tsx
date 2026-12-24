import { memo } from "react";

import { getActivityIconComponent } from "@/features/users/lib/activity-type-icon";

import { Skeleton } from "@/components/ui/Skeleton";

import { formatRelativeTime } from "@/shared/utils/date-utils";

import type { UserActivityItemDto } from "@/features/users/types";

export interface ActivityItemProps {
  activity: UserActivityItemDto;
}

function renderActivityIcon(type: UserActivityItemDto["type"]) {
  const IconComponent = getActivityIconComponent(type);
  return <IconComponent className="w-5 h-5" aria-hidden="true" />;
}

function getActivityColor(type: UserActivityItemDto["type"]): string {
  switch (type) {
    case "badge_earned":
    case "rank_milestone":
    case "peak_rank_achieved":
      return "bg-brutal-yellow text-sidebar-accent-foreground";
    case "badge_revoked":
      return "bg-destructive text-destructive-foreground";
    case "comment_created":
    case "instance_created":
    case "instance_joined":
      return "bg-brutal-cyan text-sidebar-accent-foreground";
    case "quiz_completed":
      return "bg-brand text-brand-foreground";
    case "quiz_milestone":
    case "instance_completed":
      return "bg-emerald-400 text-sidebar-accent-foreground";
    default:
      return "bg-muted text-foreground";
  }
}

function getActivityTitle(activity: UserActivityItemDto): string {
  const { type, payload } = activity;

  switch (type) {
    case "badge_earned":
      return `Earned badge: ${(payload as { name?: string }).name ?? "Achievement"}`;
    case "badge_revoked":
      return "Badge revoked";
    case "rank_milestone":
      return "Reached a new rank milestone!";
    case "peak_rank_achieved":
      return "Achieved a new peak rank!";
    case "comment_created":
      return "Left a comment";
    case "quiz_completed":
      return "Completed a quiz";
    case "quiz_milestone":
      return "Reached a quiz milestone!";
    case "instance_created":
      return "Created a challenge";
    case "instance_joined":
      return "Joined a challenge";
    case "instance_completed":
      return "Completed a challenge";
    default:
      return "Activity";
  }
}

function getActivityDescription(activity: UserActivityItemDto): string | null {
  const { type, payload } = activity;

  switch (type) {
    case "quiz_completed": {
      const p = payload as { quizTitle?: string; score?: number };
      if (p.quizTitle) {
        return p.score !== undefined
          ? `${p.score}% on "${p.quizTitle}"`
          : `"${p.quizTitle}"`;
      }
      return null;
    }
    case "badge_earned": {
      const p = payload as { description?: string };
      return p.description ?? null;
    }
    default:
      return null;
  }
}

export function ActivityItemSkeleton() {
  return (
    <div className="flex items-start gap-3 px-6 py-3.5">
      <Skeleton className="h-10 w-10 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="h-3 w-16" />
    </div>
  );
}

export const ActivityItem = memo(function ActivityItem({
  activity,
}: ActivityItemProps) {
  const colorClass = getActivityColor(activity.type);
  const title = getActivityTitle(activity);
  const description = getActivityDescription(activity);

  const timeAgo = formatRelativeTime((activity as { at?: string }).at ?? "");

  return (
    <div
      className="flex items-start gap-3 px-6 py-3.5 transition-colors hover:bg-muted/40"
      role="listitem"
      aria-label={title}
    >
      {/* Icon */}
      <div
        className={`flex size-10 items-center justify-center rounded-full border-2 border-border shrink-0 ${colorClass}`}
      >
        {renderActivityIcon(activity.type)}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{title}</p>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>

      {/* Timestamp */}
      <span className="text-xs text-muted-foreground shrink-0">{timeAgo}</span>
    </div>
  );
});
