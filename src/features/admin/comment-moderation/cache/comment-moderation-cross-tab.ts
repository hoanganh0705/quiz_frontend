import { createTypedEventChannel } from "@/lib/broadcast";

export const COMMENT_MODERATION_CHANNEL_NAME =
  "admin-comment-moderation" as const;

export type CommentModerationEventType = "admin:comment-moderation.invalidate";
export type CommentModerationMutation = "resolve" | "hide" | "restore";

const VALID_MUTATIONS = new Set<CommentModerationMutation>([
  "resolve",
  "hide",
  "restore",
]);

export interface CommentModerationEvent {
  type: CommentModerationEventType;
  tabId: string;
  timestamp: number;
  action: CommentModerationMutation;
  reportId: string | null;
  commentId: string;
}

export type BaseCommentModerationEvent = CommentModerationEvent;
export type CommentModerationInvalidatedEvent = CommentModerationEvent;

const channel = createTypedEventChannel<
  CommentModerationEventType,
  CommentModerationEvent
>(
  COMMENT_MODERATION_CHANNEL_NAME,
  "admin:comment-moderation.invalidate",
  (d) =>
    typeof d.timestamp === "number" &&
    typeof d.action === "string" &&
    VALID_MUTATIONS.has(d.action as CommentModerationMutation) &&
    typeof d.commentId === "string" &&
    d.commentId.length > 0 &&
    (d.reportId === null || typeof d.reportId === "string"),
);

export const getCommentModerationChannel = () => channel.getChannel();
export const initCommentModerationChannel = () => channel.ensureChannel();
export const closeCommentModerationChannel = () => channel.closeChannel();
export const subscribeCommentModerationInvalidate = (
  handler: (event: CommentModerationEvent) => void,
) => channel.subscribe(handler);

export function broadcastCommentModerationInvalidate(
  action: CommentModerationMutation,
  reportId: string | undefined,
  commentId: string,
): void {
  if (!commentId || !VALID_MUTATIONS.has(action)) return;
  channel.publish({
    type: "admin:comment-moderation.invalidate",
    action,
    reportId:
      typeof reportId === "string" && reportId.length > 0 ? reportId : null,
    commentId,
  });
}
