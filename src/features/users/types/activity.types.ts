import { USERS_KEYS } from "@/features/users/query-keys";

import type { UserActivityItemDto as GeneratedUserActivityItemDto } from "@/lib/api/generated/schemas";

export type UserActivityItemDtoType =
  | "badge_earned"
  | "badge_revoked"
  | "rank_milestone"
  | "peak_rank_achieved"
  | "tournament_joined"
  | "tournament_won"
  | "comment_created"
  | "quiz_completed"
  | "quiz_milestone"
  | "instance_created"
  | "instance_joined"
  | "instance_completed";

export type UserActivityItemDtoPayload = Record<string, unknown> & {
  type?: UserActivityItemDtoType;
};

export interface UserActivityItemDto {
  id: string;
  type: UserActivityItemDtoType;
  at: string;
  payload: UserActivityItemDtoPayload;
}

export function normalizeUserActivityItem(
  raw: GeneratedUserActivityItemDto | UserActivityItemDto,
): UserActivityItemDto {
  if ("eventId" in raw) {
    const type = String(raw.eventType) as UserActivityItemDtoType;
    const meta =
      raw.metadata && typeof raw.metadata === "object"
        ? (raw.metadata as Record<string, unknown>)
        : {};
    return {
      id: raw.eventId,
      type,
      at: raw.createdAt,
      payload: { ...meta, type },
    };
  }
  return raw;
}

export function myActivityKey(): readonly ["users", "me", "activity"] {
  return USERS_KEYS.myActivity();
}

export type BadgeEarnedPayload = UserActivityItemDtoPayload & {
  type: "badge_earned";
};

export type RankMilestonePayload = UserActivityItemDtoPayload & {
  type: "rank_milestone";
};

export type TournamentJoinedPayload = UserActivityItemDtoPayload & {
  type: "tournament_joined";
};

export type TournamentWonPayload = UserActivityItemDtoPayload & {
  type: "tournament_won";
};

export type QuizCompletedPayload = UserActivityItemDtoPayload & {
  type: "quiz_completed";
};

export type QuizMilestonePayload = UserActivityItemDtoPayload & {
  type: "quiz_milestone";
};

export type CommentCreatedPayload = UserActivityItemDtoPayload & {
  type: "comment_created";
};

export type InstanceCompletedPayload = UserActivityItemDtoPayload & {
  type: "instance_completed";
};

export function isBadgeActivity(
  item: UserActivityItemDto,
): item is UserActivityItemDto & { payload: BadgeEarnedPayload } {
  return item.type === "badge_earned";
}

export function isTournamentActivity(
  item: UserActivityItemDto,
): item is
  | (UserActivityItemDto & { payload: TournamentJoinedPayload })
  | (UserActivityItemDto & { payload: TournamentWonPayload }) {
  return (
    item.type === "tournament_joined" || item.type === "tournament_won"
  );
}

export function isQuizActivity(
  item: UserActivityItemDto,
): item is
  | (UserActivityItemDto & { payload: QuizCompletedPayload })
  | (UserActivityItemDto & { payload: QuizMilestonePayload }) {
  return item.type === "quiz_completed" || item.type === "quiz_milestone";
}

export function isCommentActivity(
  item: UserActivityItemDto,
): item is UserActivityItemDto & { payload: CommentCreatedPayload } {
  return item.type === "comment_created";
}
