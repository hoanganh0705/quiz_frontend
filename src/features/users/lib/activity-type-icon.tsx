import type { ComponentType } from "react";

import {
  Award,
  BookOpen,
  Calendar,
  Flag,
  MessageSquare,
  Star,
  Target,
  Trophy,
  Zap,
} from "lucide-react";

import type { UserActivityItemDto } from "@/features/users/types";

export type ActivityIconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true";
}>;

export const ACTIVITY_ICON_MAP: Readonly<
  Record<UserActivityItemDto["type"], ActivityIconComponent>
> = {
  badge_earned: Award,
  badge_revoked: Award,
  rank_milestone: Trophy,
  peak_rank_achieved: Star,
  tournament_joined: Flag,
  tournament_won: Trophy,
  comment_created: MessageSquare,
  quiz_completed: BookOpen,
  quiz_milestone: Target,
  instance_created: Calendar,
  instance_joined: Flag,
  instance_completed: BookOpen,
};

const ACTIVITY_ICON_COLOR_MAP: Readonly<
  Record<UserActivityItemDto["type"], string>
> = {
  badge_earned: "text-purple-500",
  badge_revoked: "text-destructive",
  rank_milestone: "text-amber-500",
  peak_rank_achieved: "text-amber-500",
  tournament_joined: "text-blue-500",
  tournament_won: "text-amber-500",
  comment_created: "text-indigo-500",
  quiz_completed: "text-brand",
  quiz_milestone: "text-emerald-500",
  instance_created: "text-cyan-500",
  instance_joined: "text-teal-500",
  instance_completed: "text-success",
};

const ICON_CLASS = "w-5 h-5";

export function getActivityIconComponent(
  type: string | undefined,
): ActivityIconComponent {
  if (type && type in ACTIVITY_ICON_MAP) {
    return ACTIVITY_ICON_MAP[type as UserActivityItemDto["type"]];
  }
  if (type === "tournament_completed") {
    return Trophy;
  }
  return Zap;
}

export function getActivityIcon(type: string | undefined) {
  const Icon = getActivityIconComponent(type);
  const color =
    type && type in ACTIVITY_ICON_COLOR_MAP
      ? ACTIVITY_ICON_COLOR_MAP[type as UserActivityItemDto["type"]]
      : type === "tournament_completed"
        ? "text-amber-500"
        : "text-brand";

  return <Icon className={`${ICON_CLASS} ${color}`} aria-hidden="true" />;
}
